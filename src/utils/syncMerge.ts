import type {
  BackupPayload,
  BusinessProfile,
  ServicePreset,
} from '../types';
import { DEFAULT_DOCUMENT_STYLE } from '../data/sampleData';

export interface MergeStats {
  pulledNewQuotes: number;
  pulledNewInvoices: number;
  pulledUpdatedDocs: number;
  removedDeletedDocs: number;
  pushedLocalDocs: number;
}

interface TimestampedRecord {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}

function toMs(iso?: string): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

/**
 * Merges deleted tombstone maps, keeping the latest deletion timestamp per ID.
 */
function mergeDeletedIds(
  localDeleted?: Record<string, string>,
  remoteDeleted?: Record<string, string>
): Record<string, string> {
  const merged: Record<string, string> = {};
  const allKeys = new Set([
    ...Object.keys(localDeleted || {}),
    ...Object.keys(remoteDeleted || {}),
  ]);
  for (const id of allKeys) {
    const l = localDeleted?.[id];
    const r = remoteDeleted?.[id];
    if (l && r) {
      merged[id] = toMs(l) >= toMs(r) ? l : r;
    } else if (l) {
      merged[id] = l;
    } else if (r) {
      merged[id] = r;
    }
  }
  return merged;
}

/**
 * Lossless 2-way merge for quotes, invoices, or clients:
 * - Items created on either device are ALWAYS kept (unless intentionally deleted more recently).
 * - If edited on both devices, the newer updatedAt wins.
 */
function mergeRecords<T extends TimestampedRecord>(
  localList: T[],
  remoteList: T[],
  deletedIds: Record<string, string>
): {
  merged: T[];
  pulledNew: number;
  pulledUpdated: number;
  removedByDelete: number;
  localOnly: number;
} {
  const localMap = new Map<string, T>();
  for (const item of localList) {
    localMap.set(item.id, item);
  }
  const remoteMap = new Map<string, T>();
  for (const item of remoteList) {
    remoteMap.set(item.id, item);
  }

  const allIds = new Set([...localMap.keys(), ...remoteMap.keys()]);
  const result: T[] = [];
  let pulledNew = 0;
  let pulledUpdated = 0;
  let removedByDelete = 0;
  let localOnly = 0;

  for (const id of allIds) {
    const localItem = localMap.get(id);
    const remoteItem = remoteMap.get(id);
    const deletedAtMs = toMs(deletedIds[id]);

    const localMs = localItem
      ? toMs(localItem.updatedAt || localItem.createdAt)
      : 0;
    const remoteMs = remoteItem
      ? toMs(remoteItem.updatedAt || remoteItem.createdAt)
      : 0;

    // Respect intentional deletions if the deletion happened at or after the latest edit
    if (deletedAtMs > 0 && deletedAtMs >= Math.max(localMs, remoteMs)) {
      if (localItem) {
        removedByDelete += 1;
      }
      continue;
    }

    if (localItem && remoteItem) {
      if (remoteMs > localMs) {
        result.push(remoteItem);
        pulledUpdated += 1;
      } else {
        result.push(localItem);
      }
    } else if (remoteItem) {
      result.push(remoteItem);
      pulledNew += 1;
    } else if (localItem) {
      result.push(localItem);
      localOnly += 1;
    }
  }

  // Keep newest items at the top (by createdAt/updatedAt desc)
  result.sort((a, b) => {
    const aMs = toMs(a.createdAt || a.updatedAt);
    const bMs = toMs(b.createdAt || b.updatedAt);
    return bMs - aMs;
  });

  return { merged: result, pulledNew, pulledUpdated, removedByDelete, localOnly };
}

function mergeCatalog(
  localCatalog: ServicePreset[] = [],
  remoteCatalog: ServicePreset[] = []
): ServicePreset[] {
  const byId = new Map<string, ServicePreset>();
  for (const item of remoteCatalog) {
    byId.set(item.id, item);
  }
  for (const item of localCatalog) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values());
}

function mergeBusinessProfile(
  localBiz: BusinessProfile,
  localUpdatedAt: string | undefined,
  remoteBiz: BusinessProfile,
  remoteUpdatedAt: string | undefined
): { business: BusinessProfile; updatedAt: string } {
  const localMs = toMs(localUpdatedAt);
  const remoteMs = toMs(remoteUpdatedAt);
  const primary = remoteMs > localMs ? remoteBiz : localBiz;
  const secondary = remoteMs > localMs ? localBiz : remoteBiz;

  const merged: BusinessProfile = {
    ...secondary,
    ...primary,
    // Preserve logo, signature & payment links if one side has them and the other side is blank
    logoBase64: primary.logoBase64 || secondary.logoBase64 || null,
    logoMeta: primary.logoBase64
      ? primary.logoMeta || null
      : secondary.logoMeta || null,
    ownerSignature: primary.ownerSignature || secondary.ownerSignature || null,
    includeOwnerSignatureOnPdf:
      primary.includeOwnerSignatureOnPdf ?? secondary.includeOwnerSignatureOnPdf ?? true,
    paymentLinkUrl: primary.paymentLinkUrl || secondary.paymentLinkUrl || '',
    eTransferEmail: primary.eTransferEmail || secondary.eTransferEmail || '',
    paymentInstructions:
      primary.paymentInstructions || secondary.paymentInstructions || '',
    docStyle: {
      ...DEFAULT_DOCUMENT_STYLE,
      ...(secondary.docStyle || {}),
      ...(primary.docStyle || {}),
    },
  };

  return {
    business: merged,
    updatedAt:
      remoteMs > localMs
        ? remoteUpdatedAt || new Date().toISOString()
        : localUpdatedAt || new Date().toISOString(),
  };
}

/**
 * Performs a safe 2-way merge between local device data and remote Google Drive backup.
 * Guarantees quotes/estimates/invoices created on either phone or desktop are preserved.
 */
export function mergeBackups(
  local: BackupPayload,
  remote: BackupPayload
): { merged: BackupPayload; stats: MergeStats } {
  const deletedIds = mergeDeletedIds(local.deletedIds, remote.deletedIds);

  const quotesMerge = mergeRecords(local.quotes, remote.quotes, deletedIds);
  const invoicesMerge = mergeRecords(local.invoices, remote.invoices, deletedIds);
  const clientsMerge = mergeRecords(local.clients, remote.clients, deletedIds);

  const bizMerge = mergeBusinessProfile(
    local.business,
    local.businessUpdatedAt,
    remote.business,
    remote.businessUpdatedAt
  );

  // Keep earliest valid trial start date so the 30-day clock stays consistent across phone & web
  const localTrialMs = toMs(local.trialStartedAt);
  const remoteTrialMs = toMs(remote.trialStartedAt);
  const mergedTrialStartedAt =
    localTrialMs > 0 && remoteTrialMs > 0
      ? localTrialMs <= remoteTrialMs
        ? local.trialStartedAt
        : remote.trialStartedAt
      : local.trialStartedAt || remote.trialStartedAt;

  // Keep most recently verified Pro subscription (lets Android Google Play subscription unlock Desktop Web!)
  const localSub = local.proSubscription || null;
  const remoteSub = remote.proSubscription || null;
  const mergedProSubscription =
    localSub && remoteSub
      ? toMs(remoteSub.verifiedAt) > toMs(localSub.verifiedAt)
        ? remoteSub
        : localSub
      : remoteSub || localSub;

  const merged: BackupPayload = {
    app: 'tabtally-quotes',
    version: 3,
    exportedAt: new Date().toISOString(),
    trialStartedAt: mergedTrialStartedAt,
    proSubscription: mergedProSubscription,
    business: bizMerge.business,
    businessUpdatedAt: bizMerge.updatedAt,
    serviceCatalog: mergeCatalog(local.serviceCatalog, remote.serviceCatalog),
    clients: clientsMerge.merged,
    quotes: quotesMerge.merged,
    invoices: invoicesMerge.merged,
    deletedIds,
    nextQuoteSeq: Math.max(local.nextQuoteSeq || 1001, remote.nextQuoteSeq || 1001),
    nextEstimateSeq: Math.max(
      local.nextEstimateSeq || 1001,
      remote.nextEstimateSeq || 1001
    ),
    nextInvoiceSeq: Math.max(
      local.nextInvoiceSeq || 1001,
      remote.nextInvoiceSeq || 1001
    ),
  };

  return {
    merged,
    stats: {
      pulledNewQuotes: quotesMerge.pulledNew,
      pulledNewInvoices: invoicesMerge.pulledNew,
      pulledUpdatedDocs: quotesMerge.pulledUpdated + invoicesMerge.pulledUpdated,
      removedDeletedDocs:
        quotesMerge.removedByDelete + invoicesMerge.removedByDelete,
      pushedLocalDocs: quotesMerge.localOnly + invoicesMerge.localOnly,
    },
  };
}
