export type DocumentLanguage =
  | 'en'
  | 'fr'
  | 'es'
  | 'cy'
  | 'de'
  | 'it'
  | 'pt'
  | 'nl'
  | 'pl'
  | 'sv';

export interface DocumentLanguageOption {
  code: DocumentLanguage;
  nativeName: string;
  englishName: string;
  locale: string;
}

export const DOCUMENT_LANGUAGES: DocumentLanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', locale: 'en-US' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', locale: 'fr-CA' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', locale: 'es-ES' },
  { code: 'cy', nativeName: 'Cymraeg', englishName: 'Welsh', locale: 'cy-GB' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', locale: 'de-DE' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', locale: 'it-IT' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', locale: 'pt-PT' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', locale: 'nl-NL' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', locale: 'pl-PL' },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish', locale: 'sv-SE' },
];

export interface DocTranslations {
  quoteHeading: string;
  estimateHeading: string;
  invoiceHeading: string;
  receiptHeading: string;
  quoteLabel: string;
  estimateLabel: string;
  invoiceLabel: string;
  receiptLabel: string;
  issueDate: string;
  validUntil: string;
  dueDate: string;
  paidOn: string;
  currency: string;
  fromSource: string;
  preparedFor: string;
  billTo: string;
  serviceLocation: string;
  onFile: string;
  taxNumber: string;
  description: string;
  qtyHrs: string;
  unitPrice: string;
  amount: string;
  taxExempt: string;
  subtotal: string;
  discount: string;
  includesTax: (label: string, rate: number) => string;
  taxInclusiveBadge: string;
  invoiceTotal: string;
  depositPaid: string;
  balanceDue: string;
  totalDue: string;
  totalPaid: string;
  quotedTotal: string;
  estimatedTotal: string;
  notesAndTerms: string;
  paidInFullBanner: string;
  paidInFullBody: (amount: string, invoiceNum: string, date: string) => string;
  customerApprovalHeading: string;
  approvedBy: string;
  signedOn: string;
  blankSignatureTitle: string;
  blankSignatureHint: string;
  blankSignatureLine: string;
  blankDateLine: string;
  howToPay: string;
  scanToPay: string;
  payReferenceNote: (amount: string, docNumber: string) => string;
  photoNotice: (count: number) => string;
  photoAppendixTitle: string;
  photoAppendixSubtitle: (start: number, end: number, total: number) => string;
  pageOf: (page: number, total: number) => string;
  statusDraft: string;
  statusSent: string;
  statusApproved: string;
  statusConverted: string;
  statusUnpaid: string;
  statusPaid: string;
  statusOverdue: string;
  statusPaidInFull: string;
  // Email / Reminder copy
  greeting: (name: string) => string;
  emailIntroQuote: (docLabel: string, num: string, sender: string) => string;
  emailIntroInvoice: (num: string, sender: string) => string;
  emailIntroReceipt: (num: string, sender: string) => string;
  emailSummaryHeading: string;
  emailClosingStandard: string;
  emailClosingReceipt: string;
  emailSignoff: string;
  reminderSubjectOverdue: (num: string, sender: string, amount: string, days: number) => string;
  reminderSubjectUpcoming: (num: string, sender: string, amount: string) => string;
  reminderIntroOverdue: (num: string, days: number, dueDate: string, amount: string) => string;
  reminderIntroUpcoming: (num: string, dueDate: string, amount: string) => string;
  reminderClosing: string;
}

const TRANSLATIONS: Record<DocumentLanguage, DocTranslations> = {
  en: {
    quoteHeading: 'QUOTE',
    estimateHeading: 'ESTIMATE',
    invoiceHeading: 'INVOICE',
    receiptHeading: 'PAYMENT RECEIPT',
    quoteLabel: 'Quote',
    estimateLabel: 'Estimate',
    invoiceLabel: 'Invoice',
    receiptLabel: 'Payment Receipt',
    issueDate: 'Issue Date',
    validUntil: 'Valid Until',
    dueDate: 'Due Date',
    paidOn: 'Paid On',
    currency: 'Currency',
    fromSource: 'From',
    preparedFor: 'Prepared For',
    billTo: 'Bill To',
    serviceLocation: 'Job / Service Location',
    onFile: 'On file',
    taxNumber: 'Tax #',
    description: 'Description',
    qtyHrs: 'Qty/Hrs',
    unitPrice: 'Unit Price',
    amount: 'Amount',
    taxExempt: 'Tax-exempt',
    subtotal: 'Subtotal',
    discount: 'Discount',
    includesTax: (label, rate) => `Includes ${label} (${rate}%)`,
    taxInclusiveBadge: 'Tax Inclusive',
    invoiceTotal: 'Invoice Total',
    depositPaid: 'Deposit / Paid',
    balanceDue: 'Balance Due',
    totalDue: 'Total Due',
    totalPaid: 'Total Paid',
    quotedTotal: 'Quoted Total',
    estimatedTotal: 'Estimated Total',
    notesAndTerms: 'Notes & Terms',
    paidInFullBanner: 'Payment Received — Paid in Full',
    paidInFullBody: (amount, num, date) =>
      `Thank you for your payment of ${amount} for Invoice #${num}. Recorded on ${date}. Please retain this receipt for your records.`,
    customerApprovalHeading: 'Customer Approval & Signature',
    approvedBy: 'Approved by',
    signedOn: 'Signed on',
    blankSignatureTitle: 'Client Approval & Signature',
    blankSignatureHint: 'By signing below, you approve the services and pricing outlined above.',
    blankSignatureLine: 'Client Signature',
    blankDateLine: 'Date',
    howToPay: 'How to Pay',
    scanToPay: 'Scan to Pay',
    payReferenceNote: (amount, num) =>
      `Please verify the balance due (${amount}) and include #${num} as your payment reference.`,
    photoNotice: (count) =>
      `See attached Job Site & Reference Photos (${count} photo${count === 1 ? '' : 's'}) on the following page${count > 4 ? 's' : ''}.`,
    photoAppendixTitle: 'Job Site & Reference Photos',
    photoAppendixSubtitle: (s, e, t) => `Photos ${s}–${e} of ${t}`,
    pageOf: (p, t) => `Page ${p} of ${t}`,
    statusDraft: 'DRAFT',
    statusSent: 'SENT',
    statusApproved: 'APPROVED',
    statusConverted: 'CONVERTED',
    statusUnpaid: 'UNPAID',
    statusPaid: 'PAID',
    statusOverdue: 'OVERDUE',
    statusPaidInFull: 'PAID IN FULL',
    greeting: (name) => `Hi ${name || 'there'},`,
    emailIntroQuote: (docLabel, num, sender) =>
      `Please find your ${docLabel.toLowerCase()} (#${num}) from ${sender} below for your review and approval.`,
    emailIntroInvoice: (num, sender) =>
      `Please find your invoice (#${num}) from ${sender} below.`,
    emailIntroReceipt: (num, sender) =>
      `Thank you for your payment! Please find your paid receipt for Invoice #${num} from ${sender} below.`,
    emailSummaryHeading: 'Summary of Items:',
    emailClosingStandard:
      'Please reply to this email if you have any questions or would like to proceed.',
    emailClosingReceipt:
      'We truly appreciate your business. Please keep this receipt for your records!',
    emailSignoff: 'Best regards,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Payment Reminder: Invoice #${num} (${days} day${days === 1 ? '' : 's'} overdue) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Friendly Payment Reminder: Invoice #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `This is a friendly reminder that Invoice #${num} (due ${dueDate}) is now ${days} day${days === 1 ? '' : 's'} past due with a remaining balance of ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `This is a friendly reminder regarding Invoice #${num} (due ${dueDate}) with a remaining balance of ${amount}.`,
    reminderClosing:
      'If you have already sent payment, please disregard this note and thank you! Otherwise, please use the payment details below or reply if you have any questions.',
  },

  fr: {
    quoteHeading: 'DEVIS',
    estimateHeading: 'ESTIMATION',
    invoiceHeading: 'FACTURE',
    receiptHeading: 'REÇU DE PAIEMENT',
    quoteLabel: 'Devis',
    estimateLabel: 'Estimation',
    invoiceLabel: 'Facture',
    receiptLabel: 'Reçu de paiement',
    issueDate: 'Date d’émission',
    validUntil: 'Valide jusqu’au',
    dueDate: 'Date d’échéance',
    paidOn: 'Payé le',
    currency: 'Devise',
    fromSource: 'Réf.',
    preparedFor: 'Préparé pour',
    billTo: 'Facturer à',
    serviceLocation: 'Lieu des travaux / service',
    onFile: 'Au dossier',
    taxNumber: 'N° de taxe',
    description: 'Description',
    qtyHrs: 'Qté/H',
    unitPrice: 'Prix unit.',
    amount: 'Montant',
    taxExempt: 'Exonéré de taxe',
    subtotal: 'Sous-total',
    discount: 'Rabais',
    includesTax: (label, rate) => `Inclut ${label} (${rate} %)`,
    taxInclusiveBadge: 'Taxes incluses',
    invoiceTotal: 'Total de la facture',
    depositPaid: 'Acompte / Payé',
    balanceDue: 'Solde dû',
    totalDue: 'Total à payer',
    totalPaid: 'Total payé',
    quotedTotal: 'Total du devis',
    estimatedTotal: 'Total estimé',
    notesAndTerms: 'Notes et conditions',
    paidInFullBanner: 'Paiement reçu — Payé en entier',
    paidInFullBody: (amount, num, date) =>
      `Merci pour votre paiement de ${amount} pour la facture #${num}. Enregistré le ${date}. Veuillez conserver ce reçu pour vos dossiers.`,
    customerApprovalHeading: 'Approbation et signature du client',
    approvedBy: 'Approuvé par',
    signedOn: 'Signé le',
    blankSignatureTitle: 'Approbation et signature du client',
    blankSignatureHint: 'En signant ci-dessous, vous approuvez les services et tarifs indiqués ci-dessus.',
    blankSignatureLine: 'Signature du client',
    blankDateLine: 'Date',
    howToPay: 'Comment payer',
    scanToPay: 'Scanner pour payer',
    payReferenceNote: (amount, num) =>
      `Veuillez vérifier le solde dû (${amount}) et indiquer #${num} en référence de paiement.`,
    photoNotice: (count) =>
      `Voir les photos du chantier en pièce jointe (${count} photo${count === 1 ? '' : 's'}) sur la page suivante.`,
    photoAppendixTitle: 'Photos du chantier et références',
    photoAppendixSubtitle: (s, e, t) => `Photos ${s}–${e} sur ${t}`,
    pageOf: (p, t) => `Page ${p} sur ${t}`,
    statusDraft: 'BROUILLON',
    statusSent: 'ENVOYÉ',
    statusApproved: 'APPROUVÉ',
    statusConverted: 'FACTURÉ',
    statusUnpaid: 'IMPAYÉE',
    statusPaid: 'PAYÉE',
    statusOverdue: 'EN RETARD',
    statusPaidInFull: 'PAYÉ EN ENTIER',
    greeting: (name) => `Bonjour ${name || ''},`.replace(' ,', ','),
    emailIntroQuote: (docLabel, num, sender) =>
      `Veuillez trouver ci-dessous votre ${docLabel.toLowerCase()} (#${num}) de ${sender} pour révision et approbation.`,
    emailIntroInvoice: (num, sender) =>
      `Veuillez trouver ci-dessous votre facture (#${num}) de ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `Merci pour votre paiement ! Voici votre reçu de paiement pour la facture #${num} de ${sender}.`,
    emailSummaryHeading: 'Résumé des articles :',
    emailClosingStandard:
      'N’hésitez pas à répondre à ce courriel si vous avez des questions.',
    emailClosingReceipt:
      'Merci beaucoup pour votre confiance. Veuillez conserver ce reçu pour vos dossiers.',
    emailSignoff: 'Cordialement,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Rappel de paiement : Facture #${num} (${days} j de retard) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Rappel amical : Facture #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Petit rappel amical : la facture #${num} (échéance le ${dueDate}) accuse un retard de ${days} jour${days === 1 ? '' : 's'} avec un solde de ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Petit rappel concernant la facture #${num} (échéance le ${dueDate}) d’un solde de ${amount}.`,
    reminderClosing:
      'Si votre paiement a déjà été envoyé, veuillez ignorer ce message et merci ! Sinon, vous trouverez les options de paiement ci-dessous.',
  },

  es: {
    quoteHeading: 'PRESUPUESTO',
    estimateHeading: 'ESTIMACIÓN',
    invoiceHeading: 'FACTURA',
    receiptHeading: 'RECIBO DE PAGO',
    quoteLabel: 'Presupuesto',
    estimateLabel: 'Estimación',
    invoiceLabel: 'Factura',
    receiptLabel: 'Recibo de pago',
    issueDate: 'Fecha de emisión',
    validUntil: 'Válido hasta',
    dueDate: 'Fecha de vencimiento',
    paidOn: 'Pagado el',
    currency: 'Moneda',
    fromSource: 'De',
    preparedFor: 'Preparado para',
    billTo: 'Facturar a',
    serviceLocation: 'Lugar del servicio',
    onFile: 'Registrado',
    taxNumber: 'NIF / ID Fiscal',
    description: 'Descripción',
    qtyHrs: 'Cant/Hrs',
    unitPrice: 'Precio unit.',
    amount: 'Importe',
    taxExempt: 'Exento de impuestos',
    subtotal: 'Subtotal',
    discount: 'Descuento',
    includesTax: (label, rate) => `Incluye ${label} (${rate}%)`,
    taxInclusiveBadge: 'Impuestos incluidos',
    invoiceTotal: 'Total factura',
    depositPaid: 'Anticipo / Pagado',
    balanceDue: 'Saldo pendiente',
    totalDue: 'Total a pagar',
    totalPaid: 'Total pagado',
    quotedTotal: 'Total presupuestado',
    estimatedTotal: 'Total estimado',
    notesAndTerms: 'Notas y condiciones',
    paidInFullBanner: 'Pago recibido — Pagado en su totalidad',
    paidInFullBody: (amount, num, date) =>
      `Gracias por su pago de ${amount} correspondiente a la Factura #${num}. Registrado el ${date}. Conserve este recibo para sus registros.`,
    customerApprovalHeading: 'Aprobación y firma del cliente',
    approvedBy: 'Aprobado por',
    signedOn: 'Firmado el',
    blankSignatureTitle: 'Aprobación y firma del cliente',
    blankSignatureHint: 'Al firmar abajo, aprueba los servicios y precios detallados arriba.',
    blankSignatureLine: 'Firma del cliente',
    blankDateLine: 'Fecha',
    howToPay: 'Cómo pagar',
    scanToPay: 'Escanear para pagar',
    payReferenceNote: (amount, num) =>
      `Verifique el saldo pendiente (${amount}) e incluya #${num} como referencia de pago.`,
    photoNotice: (count) =>
      `Consulte las fotos del trabajo adjuntas (${count} foto${count === 1 ? '' : 's'}) en las páginas siguientes.`,
    photoAppendixTitle: 'Fotos del trabajo y referencia',
    photoAppendixSubtitle: (s, e, t) => `Fotos ${s}–${e} de ${t}`,
    pageOf: (p, t) => `Página ${p} de ${t}`,
    statusDraft: 'BORRADOR',
    statusSent: 'ENVIADO',
    statusApproved: 'APROBADO',
    statusConverted: 'FACTURADO',
    statusUnpaid: 'PENDIENTE',
    statusPaid: 'PAGADA',
    statusOverdue: 'VENCIDA',
    statusPaidInFull: 'PAGADO TOTAL',
    greeting: (name) => `Hola ${name || ''},`.replace(' ,', ','),
    emailIntroQuote: (docLabel, num, sender) =>
      `Adjuntamos su ${docLabel.toLowerCase()} (#${num}) de ${sender} para su revisión y aprobación.`,
    emailIntroInvoice: (num, sender) =>
      `Adjuntamos su factura (#${num}) de ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `¡Gracias por su pago! Aquí tiene su recibo de pago de la Factura #${num} de ${sender}.`,
    emailSummaryHeading: 'Resumen de conceptos:',
    emailClosingStandard:
      'Responda a este correo si tiene alguna pregunta o desea continuar.',
    emailClosingReceipt:
      'Agradecemos mucho su confianza. Conserve este recibo para sus archivos.',
    emailSignoff: 'Saludos cordiales,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Recordatorio de pago: Factura #${num} (${days} día${days === 1 ? '' : 's'} vencida) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Recordatorio amable: Factura #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Le recordamos amablemente que la Factura #${num} (vencimiento ${dueDate}) tiene ${days} día${days === 1 ? '' : 's'} de atraso con un saldo pendiente de ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Le recordamos amablemente sobre la Factura #${num} (vencimiento ${dueDate}) con un saldo pendiente de ${amount}.`,
    reminderClosing:
      'Si ya realizó el pago, ignore este mensaje y ¡muchas gracias! De lo contrario, utilice los datos de pago a continuación.',
  },

  cy: {
    quoteHeading: 'DYFYNBRIS',
    estimateHeading: 'AMCANGYFRIF',
    invoiceHeading: 'ANFONEB',
    receiptHeading: 'DERBYNNEB TALU',
    quoteLabel: 'Dyfynbris',
    estimateLabel: 'Amcangyfrif',
    invoiceLabel: 'Anfoneb',
    receiptLabel: 'Derbynneb Talu',
    issueDate: 'Dyddiad Cyhoeddi',
    validUntil: 'Dilys Tan',
    dueDate: 'Dyddiad Dyledus',
    paidOn: 'Talwyd Ar',
    currency: 'Arian Cyfred',
    fromSource: 'O',
    preparedFor: 'Paratowyd ar gyfer',
    billTo: 'Anfonebu i',
    serviceLocation: 'Lleoliad y Gwaith',
    onFile: 'Ar ffeil',
    taxNumber: 'Rhif Treth / TAW',
    description: 'Disgrifiad',
    qtyHrs: 'Nifer/Oriau',
    unitPrice: 'Pris Uned',
    amount: 'Swm',
    taxExempt: 'Di-dreth',
    subtotal: 'Is-gyfanswm',
    discount: 'Gostyngiad',
    includesTax: (label, rate) => `Yn cynnwys ${label} (${rate}%)`,
    taxInclusiveBadge: 'Treth wedi’i chynnwys',
    invoiceTotal: 'Cyfanswm yr Anfoneb',
    depositPaid: 'Blaendal / Talwyd',
    balanceDue: 'Balans yn Ddyledus',
    totalDue: 'Cyfanswm yn Ddyledus',
    totalPaid: 'Cyfanswm a Dalwyd',
    quotedTotal: 'Cyfanswm y Dyfynbris',
    estimatedTotal: 'Cyfanswm Amcangyfrifedig',
    notesAndTerms: 'Nodiadau a Thelerau',
    paidInFullBanner: 'Taliad wedi’i Dderbyn — Wedi’i Dalu’n Llawn',
    paidInFullBody: (amount, num, date) =>
      `Diolch am eich taliad o ${amount} ar gyfer Anfoneb #${num}. Cofnodwyd ar ${date}. Cadwch y dderbynneb hon ar gyfer eich cofnodion.`,
    customerApprovalHeading: 'Cymeradwyaeth a Llofnod y Cwsmer',
    approvedBy: 'Cymeradwywyd gan',
    signedOn: 'Llofnodwyd ar',
    blankSignatureTitle: 'Cymeradwyaeth a Llofnod y Cwsmer',
    blankSignatureHint: 'Drwy lofnodi isod, rydych yn cymeradwyo’r gwasanaethau a’r prisiau uchod.',
    blankSignatureLine: 'Llofnod y Cwsmer',
    blankDateLine: 'Dyddiad',
    howToPay: 'Sut i Dalu',
    scanToPay: 'Sganio i Dalu',
    payReferenceNote: (amount, num) =>
      `Gwiriwch y balans sy’n ddyledus (${amount}) a chynhwyswch #${num} fel eich cyfeirnod taliad.`,
    photoNotice: (count) =>
      `Gweler lluniau’r safle gwaith sydd ynghlwm (${count} llun) ar y tudalennau canlynol.`,
    photoAppendixTitle: 'Lluniau Safle Gwaith a Chyfeirnod',
    photoAppendixSubtitle: (s, e, t) => `Lluniau ${s}–${e} o ${t}`,
    pageOf: (p, t) => `Tudalen ${p} o ${t}`,
    statusDraft: 'DRAFFT',
    statusSent: 'ANFONWYD',
    statusApproved: 'CYMERADWYWYD',
    statusConverted: 'ANFONEBWYD',
    statusUnpaid: 'HEB EI THALU',
    statusPaid: 'TALWYD',
    statusOverdue: 'YN HIRDDYLEDUS',
    statusPaidInFull: 'TALWYD YN LLAWN',
    greeting: (name) => `Helo ${name || ''},`.replace(' ,', ','),
    emailIntroQuote: (docLabel, num, sender) =>
      `Gweler eich ${docLabel.toLowerCase()} (#${num}) gan ${sender} isod i’w adolygu a’i gymeradwyo.`,
    emailIntroInvoice: (num, sender) =>
      `Gweler eich anfoneb (#${num}) gan ${sender} isod.`,
    emailIntroReceipt: (num, sender) =>
      `Diolch am eich taliad! Gweler eich derbynneb talu ar gyfer Anfoneb #${num} gan ${sender} isod.`,
    emailSummaryHeading: 'Crynodeb o’r Eitemau:',
    emailClosingStandard:
      'Atebwch yr e-bost hwn os oes gennych unrhyw gwestiynau neu os hoffech symud ymlaen.',
    emailClosingReceipt:
      'Rydym yn gwerthfawrogi eich busnes yn fawr. Cadwch y dderbynneb hon ar gyfer eich cofnodion!',
    emailSignoff: 'Cofion cynnes,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Nodyn Atgoffa Talu: Anfoneb #${num} (${days} diwrnod yn hwyr) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Nodyn Atgoffa Cyfeillgar: Anfoneb #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Nodyn atgoffa cyfeillgar bod Anfoneb #${num} (dyledus ${dueDate}) bellach yn ${days} diwrnod yn hwyr gyda balans o ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Nodyn atgoffa cyfeillgar ynglŷn ag Anfoneb #${num} (dyledus ${dueDate}) gyda balans o ${amount}.`,
    reminderClosing:
      'Os ydych eisoes wedi anfon y taliad, anwybyddwch y neges hon a diolch! Fel arall, defnyddiwch y manylion talu isod.',
  },

  de: {
    quoteHeading: 'ANGEBOT',
    estimateHeading: 'KOSTENVORANSCHLAG',
    invoiceHeading: 'RECHNUNG',
    receiptHeading: 'ZAHLUNGSQUITTUNG',
    quoteLabel: 'Angebot',
    estimateLabel: 'Kostenvoranschlag',
    invoiceLabel: 'Rechnung',
    receiptLabel: 'Zahlungsquittung',
    issueDate: 'Ausstellungsdatum',
    validUntil: 'Gültig bis',
    dueDate: 'Fälligkeitsdatum',
    paidOn: 'Bezahlt am',
    currency: 'Währung',
    fromSource: 'Aus',
    preparedFor: 'Erstellt für',
    billTo: 'Rechnungsempfänger',
    serviceLocation: 'Leistungsort',
    onFile: 'Hinterlegt',
    taxNumber: 'Steuernr. / USt-IdNr.',
    description: 'Beschreibung',
    qtyHrs: 'Menge/Std',
    unitPrice: 'Einzelpreis',
    amount: 'Betrag',
    taxExempt: 'Steuerfrei',
    subtotal: 'Zwischensumme',
    discount: 'Rabatt',
    includesTax: (label, rate) => `Enthält ${label} (${rate}%)`,
    taxInclusiveBadge: 'Inkl. Steuer',
    invoiceTotal: 'Rechnungssumme',
    depositPaid: 'Anzahlung / Bezahlt',
    balanceDue: 'Offener Betrag',
    totalDue: 'Gesamtbetrag',
    totalPaid: 'Bezahlter Betrag',
    quotedTotal: 'Angebotssumme',
    estimatedTotal: 'Geschätzte Summe',
    notesAndTerms: 'Hinweise & Bedingungen',
    paidInFullBanner: 'Zahlung erhalten — Vollständig bezahlt',
    paidInFullBody: (amount, num, date) =>
      `Vielen Dank für Ihre Zahlung von ${amount} für Rechnung #${num}. Verbucht am ${date}. Bitte bewahren Sie diese Quittung für Ihre Unterlagen auf.`,
    customerApprovalHeading: 'Kundenfreigabe & Unterschrift',
    approvedBy: 'Genehmigt von',
    signedOn: 'Unterschrieben am',
    blankSignatureTitle: 'Kundenfreigabe & Unterschrift',
    blankSignatureHint: 'Mit Ihrer Unterschrift bestätigen Sie die oben aufgeführten Leistungen und Preise.',
    blankSignatureLine: 'Unterschrift Kunde',
    blankDateLine: 'Datum',
    howToPay: 'Zahlungsinformationen',
    scanToPay: 'Scannen & Bezahlen',
    payReferenceNote: (amount, num) =>
      `Bitte prüfen Sie den offenen Betrag (${amount}) und geben Sie #${num} als Verwendungszweck an.`,
    photoNotice: (count) =>
      `Siehe beigefügte Einsatzfotos (${count} Foto${count === 1 ? '' : 's'}) auf den folgenden Seiten.`,
    photoAppendixTitle: 'Einsatz- & Referenzfotos',
    photoAppendixSubtitle: (s, e, t) => `Fotos ${s}–${e} von ${t}`,
    pageOf: (p, t) => `Seite ${p} von ${t}`,
    statusDraft: 'ENTWURF',
    statusSent: 'GESENDET',
    statusApproved: 'GENEHMIGT',
    statusConverted: 'ABGERECHNET',
    statusUnpaid: 'OFFEN',
    statusPaid: 'BEZAHLT',
    statusOverdue: 'ÜBERFÄLLIG',
    statusPaidInFull: 'VOLL BEZAHLT',
    greeting: (name) => `Hallo ${name || ''},`.replace(' ,', ','),
    emailIntroQuote: (docLabel, num, sender) =>
      `Anbei erhalten Sie Ihr ${docLabel} (#${num}) von ${sender} zur Prüfung und Freigabe.`,
    emailIntroInvoice: (num, sender) =>
      `Anbei erhalten Sie Ihre Rechnung (#${num}) von ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `Vielen Dank für Ihre Zahlung! Anbei Ihre Zahlungsquittung für Rechnung #${num} von ${sender}.`,
    emailSummaryHeading: 'Leistungsübersicht:',
    emailClosingStandard:
      'Bitte antworten Sie auf diese E-Mail bei Fragen oder zur Auftragsbestätigung.',
    emailClosingReceipt:
      'Vielen Dank für Ihr Vertrauen. Bitte bewahren Sie diese Quittung für Ihre Unterlagen auf.',
    emailSignoff: 'Mit freundlichen Grüßen,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Zahlungserinnerung: Rechnung #${num} (${days} Tag${days === 1 ? '' : 'e'} überfällig) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Freundliche Zahlungserinnerung: Rechnung #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Dies ist eine freundliche Erinnerung, dass Rechnung #${num} (fällig am ${dueDate}) seit ${days} Tag${days === 1 ? '' : 'en'} mit einem offenen Betrag von ${amount} überfällig ist.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Freundliche Erinnerung an Rechnung #${num} (fällig am ${dueDate}) über ${amount}.`,
    reminderClosing:
      'Falls Sie bereits bezahlt haben, betrachten Sie diese Nachricht bitte als gegenstandslos. Vielen Dank!',
  },

  it: {
    quoteHeading: 'PREVENTIVO',
    estimateHeading: 'STIMA',
    invoiceHeading: 'FATTURA',
    receiptHeading: 'RICEVUTA DI PAGAMENTO',
    quoteLabel: 'Preventivo',
    estimateLabel: 'Stima',
    invoiceLabel: 'Fattura',
    receiptLabel: 'Ricevuta di pagamento',
    issueDate: 'Data emissione',
    validUntil: 'Valido fino al',
    dueDate: 'Scadenza',
    paidOn: 'Pagato il',
    currency: 'Valuta',
    fromSource: 'Da',
    preparedFor: 'Preparato per',
    billTo: 'Intestato a',
    serviceLocation: 'Luogo del servizio',
    onFile: 'In archivio',
    taxNumber: 'P. IVA / Cod. Fisc.',
    description: 'Descrizione',
    qtyHrs: 'Qtà/Ore',
    unitPrice: 'Prezzo unit.',
    amount: 'Importo',
    taxExempt: 'Esente IVA',
    subtotal: 'Subtotale',
    discount: 'Sconto',
    includesTax: (label, rate) => `Include ${label} (${rate}%)`,
    taxInclusiveBadge: 'IVA inclusa',
    invoiceTotal: 'Totale fattura',
    depositPaid: 'Acconto / Pagato',
    balanceDue: 'Saldo dovuto',
    totalDue: 'Totale dovuto',
    totalPaid: 'Totale pagato',
    quotedTotal: 'Totale preventivo',
    estimatedTotal: 'Totale stimato',
    notesAndTerms: 'Note e condizioni',
    paidInFullBanner: 'Pagamento ricevuto — Saldato',
    paidInFullBody: (amount, num, date) =>
      `Grazie per il pagamento di ${amount} per la Fattura #${num}. Registrato il ${date}. Conserva questa ricevuta per i tuoi archivi.`,
    customerApprovalHeading: 'Approvazione e firma del cliente',
    approvedBy: 'Approvato da',
    signedOn: 'Firmato il',
    blankSignatureTitle: 'Approvazione e firma del cliente',
    blankSignatureHint: 'Firmando qui sotto, approvi i servizi e i prezzi indicati sopra.',
    blankSignatureLine: 'Firma del cliente',
    blankDateLine: 'Data',
    howToPay: 'Come pagare',
    scanToPay: 'Scansiona per pagare',
    payReferenceNote: (amount, num) =>
      `Verifica il saldo dovuto (${amount}) e indica #${num} come causale del pagamento.`,
    photoNotice: (count) =>
      `Vedi le foto allegate del lavoro (${count} foto) nelle pagine seguenti.`,
    photoAppendixTitle: 'Foto del lavoro e riferimenti',
    photoAppendixSubtitle: (s, e, t) => `Foto ${s}–${e} di ${t}`,
    pageOf: (p, t) => `Pagina ${p} di ${t}`,
    statusDraft: 'BOZZA',
    statusSent: 'INVIATO',
    statusApproved: 'APPROVATO',
    statusConverted: 'FATTURATO',
    statusUnpaid: 'NON PAGATA',
    statusPaid: 'PAGATA',
    statusOverdue: 'SCADUTA',
    statusPaidInFull: 'SALDATO',
    greeting: (name) => `Gentile ${name || 'Cliente'},`,
    emailIntroQuote: (docLabel, num, sender) =>
      `In allegato il suo ${docLabel.toLowerCase()} (#${num}) da ${sender} per revisione e approvazione.`,
    emailIntroInvoice: (num, sender) =>
      `In allegato la sua fattura (#${num}) da ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `Grazie per il pagamento! Ecco la ricevuta per la Fattura #${num} da ${sender}.`,
    emailSummaryHeading: 'Riepilogo voci:',
    emailClosingStandard:
      'Risponda a questa email per qualsiasi domanda o per confermare.',
    emailClosingReceipt:
      'Grazie per la fiducia. Conservi questa ricevuta per i suoi archivi.',
    emailSignoff: 'Cordiali saluti,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Promemoria pagamento: Fattura #${num} (scaduta da ${days} gg) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Promemoria pagamento: Fattura #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Le ricordiamo gentilmente che la Fattura #${num} (scadenza ${dueDate}) è scaduta da ${days} giorn${days === 1 ? 'o' : 'i'} con un saldo di ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Le ricordiamo gentilmente la Fattura #${num} (scadenza ${dueDate}) con saldo di ${amount}.`,
    reminderClosing:
      'Se ha già provveduto al pagamento, ignori questo messaggio. Grazie!',
  },

  pt: {
    quoteHeading: 'ORÇAMENTO',
    estimateHeading: 'ESTIMATIVA',
    invoiceHeading: 'FATURA',
    receiptHeading: 'RECIBO DE PAGAMENTO',
    quoteLabel: 'Orçamento',
    estimateLabel: 'Estimativa',
    invoiceLabel: 'Fatura',
    receiptLabel: 'Recibo de pagamento',
    issueDate: 'Data de emissão',
    validUntil: 'Válido até',
    dueDate: 'Vencimento',
    paidOn: 'Pago em',
    currency: 'Moeda',
    fromSource: 'De',
    preparedFor: 'Preparado para',
    billTo: 'Faturar a',
    serviceLocation: 'Local do serviço',
    onFile: 'Em arquivo',
    taxNumber: 'NIF / CNPJ',
    description: 'Descrição',
    qtyHrs: 'Qtd/Hrs',
    unitPrice: 'Preço unit.',
    amount: 'Valor',
    taxExempt: 'Isento de imposto',
    subtotal: 'Subtotal',
    discount: 'Desconto',
    includesTax: (label, rate) => `Inclui ${label} (${rate}%)`,
    taxInclusiveBadge: 'Imposto incluído',
    invoiceTotal: 'Total da fatura',
    depositPaid: 'Sinal / Pago',
    balanceDue: 'Saldo a pagar',
    totalDue: 'Total a pagar',
    totalPaid: 'Total pago',
    quotedTotal: 'Total orçado',
    estimatedTotal: 'Total estimado',
    notesAndTerms: 'Notas e condições',
    paidInFullBanner: 'Pagamento recebido — Pago integralmente',
    paidInFullBody: (amount, num, date) =>
      `Obrigado pelo pagamento de ${amount} referente à Fatura #${num}. Registrado em ${date}. Guarde este recibo para seus registros.`,
    customerApprovalHeading: 'Aprovação e assinatura do cliente',
    approvedBy: 'Aprovado por',
    signedOn: 'Assinado em',
    blankSignatureTitle: 'Aprovação e assinatura do cliente',
    blankSignatureHint: 'Ao assinar abaixo, você aprova os serviços e valores descritos acima.',
    blankSignatureLine: 'Assinatura do cliente',
    blankDateLine: 'Data',
    howToPay: 'Como pagar',
    scanToPay: 'Escanear para pagar',
    payReferenceNote: (amount, num) =>
      `Verifique o saldo devido (${amount}) e informe #${num} como referência do pagamento.`,
    photoNotice: (count) =>
      `Veja as fotos do serviço em anexo (${count} foto${count === 1 ? '' : 's'}) nas páginas seguintes.`,
    photoAppendixTitle: 'Fotos do serviço e referência',
    photoAppendixSubtitle: (s, e, t) => `Fotos ${s}–${e} de ${t}`,
    pageOf: (p, t) => `Página ${p} de ${t}`,
    statusDraft: 'RASCUNHO',
    statusSent: 'ENVIADO',
    statusApproved: 'APROVADO',
    statusConverted: 'FATURADO',
    statusUnpaid: 'EM ABERTO',
    statusPaid: 'PAGA',
    statusOverdue: 'ATRASADA',
    statusPaidInFull: 'PAGO TOTAL',
    greeting: (name) => `Olá ${name || ''},`.replace(' ,', ','),
    emailIntroQuote: (docLabel, num, sender) =>
      `Segue abaixo seu ${docLabel.toLowerCase()} (#${num}) de ${sender} para revisão e aprovação.`,
    emailIntroInvoice: (num, sender) =>
      `Segue abaixo sua fatura (#${num}) de ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `Obrigado pelo pagamento! Segue o recibo da Fatura #${num} de ${sender}.`,
    emailSummaryHeading: 'Resumo dos itens:',
    emailClosingStandard:
      'Responda a este e-mail se tiver alguma dúvida ou desejar prosseguir.',
    emailClosingReceipt:
      'Agradecemos muito pela preferência. Guarde este recibo para seus registros.',
    emailSignoff: 'Atenciosamente,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Lembrete de pagamento: Fatura #${num} (${days} dia${days === 1 ? '' : 's'} em atraso) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Lembrete amigável: Fatura #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Lembramos gentilmente que a Fatura #${num} (vencimento ${dueDate}) está há ${days} dia${days === 1 ? '' : 's'} em atraso com saldo de ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Lembramos gentilmente sobre a Fatura #${num} (vencimento ${dueDate}) com saldo de ${amount}.`,
    reminderClosing:
      'Se o pagamento já foi efetuado, desconsidere esta mensagem. Muito obrigado!',
  },

  nl: {
    quoteHeading: 'OFFERTE',
    estimateHeading: 'RAMING',
    invoiceHeading: 'FACTUUR',
    receiptHeading: 'BETALINGSBEWIJS',
    quoteLabel: 'Offerte',
    estimateLabel: 'Raming',
    invoiceLabel: 'Factuur',
    receiptLabel: 'Betalingsbewijs',
    issueDate: 'Factuurdatum',
    validUntil: 'Geldig tot',
    dueDate: 'Vervaldatum',
    paidOn: 'Betaald op',
    currency: 'Valuta',
    fromSource: 'Van',
    preparedFor: 'Opgesteld voor',
    billTo: 'Factureren aan',
    serviceLocation: 'Werklocatie',
    onFile: 'Bekend',
    taxNumber: 'BTW-nummer',
    description: 'Omschrijving',
    qtyHrs: 'Aantal/Uur',
    unitPrice: 'Eenheidsprijs',
    amount: 'Bedrag',
    taxExempt: 'BTW-vrij',
    subtotal: 'Subtotaal',
    discount: 'Korting',
    includesTax: (label, rate) => `Inclusief ${label} (${rate}%)`,
    taxInclusiveBadge: 'Inclusief btw',
    invoiceTotal: 'Factuurtotaal',
    depositPaid: 'Aanbetaling / Betaald',
    balanceDue: 'Openstaand saldo',
    totalDue: 'Totaal te voldoen',
    totalPaid: 'Totaal betaald',
    quotedTotal: 'Totaal offerte',
    estimatedTotal: 'Geschat totaal',
    notesAndTerms: 'Opmerkingen & voorwaarden',
    paidInFullBanner: 'Betaling ontvangen — Volledig voldaan',
    paidInFullBody: (amount, num, date) =>
      `Hartelijk dank voor uw betaling van ${amount} voor Factuur #${num}. Verwerkt op ${date}. Bewaar dit betalingsbewijs voor uw administratie.`,
    customerApprovalHeading: 'Akkoord & handtekening klant',
    approvedBy: 'Goedgekeurd door',
    signedOn: 'Getekend op',
    blankSignatureTitle: 'Akkoord & handtekening klant',
    blankSignatureHint: 'Door hieronder te tekenen gaat u akkoord met de bovenstaande werkzaamheden en prijzen.',
    blankSignatureLine: 'Handtekening klant',
    blankDateLine: 'Datum',
    howToPay: 'Betaalgegevens',
    scanToPay: 'Scan om te betalen',
    payReferenceNote: (amount, num) =>
      `Controleer het openstaande bedrag (${amount}) en vermeld #${num} als betalingskenmerk.`,
    photoNotice: (count) =>
      `Zie bijgevoegde werkfoto’s (${count} foto${count === 1 ? '' : '’s'}) op de volgende pagina’s.`,
    photoAppendixTitle: 'Werk- & referentiefoto’s',
    photoAppendixSubtitle: (s, e, t) => `Foto’s ${s}–${e} van ${t}`,
    pageOf: (p, t) => `Pagina ${p} van ${t}`,
    statusDraft: 'CONCEPT',
    statusSent: 'VERZONDEN',
    statusApproved: 'GOEDGEKEURD',
    statusConverted: 'GEFACTUREERD',
    statusUnpaid: 'OPENSTAAND',
    statusPaid: 'BETAALD',
    statusOverdue: 'VERVALLEN',
    statusPaidInFull: 'VOLLEDIG BETAALD',
    greeting: (name) => `Beste ${name || 'klant'},`,
    emailIntroQuote: (docLabel, num, sender) =>
      `Hierbij ontvangt u uw ${docLabel.toLowerCase()} (#${num}) van ${sender} ter beoordeling en akkoord.`,
    emailIntroInvoice: (num, sender) =>
      `Hierbij ontvangt u uw factuur (#${num}) van ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `Hartelijk dank voor uw betaling! Hierbij uw betalingsbewijs voor Factuur #${num} van ${sender}.`,
    emailSummaryHeading: 'Overzicht:',
    emailClosingStandard:
      'Beantwoord deze e-mail gerust als u vragen heeft.',
    emailClosingReceipt:
      'Hartelijk dank voor uw vertrouwen. Bewaar dit betalingsbewijs voor uw administratie.',
    emailSignoff: 'Met vriendelijke groet,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Betalingsherinnering: Factuur #${num} (${days} dag${days === 1 ? '' : 'en'} vervallen) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Vriendelijke herinnering: Factuur #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Een vriendelijke herinnering dat Factuur #${num} (vervaldatum ${dueDate}) inmiddels ${days} dag${days === 1 ? '' : 'en'} is vervallen met een openstaand saldo van ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Een vriendelijke herinnering voor Factuur #${num} (vervaldatum ${dueDate}) met een saldo van ${amount}.`,
    reminderClosing:
      'Heeft u inmiddels betaald? Dan kunt u dit bericht negeren. Hartelijk dank!',
  },

  pl: {
    quoteHeading: 'WYCENA',
    estimateHeading: 'KOSZTORYS',
    invoiceHeading: 'FAKTURA',
    receiptHeading: 'POTWIERDZENIE ZAPŁATY',
    quoteLabel: 'Wycena',
    estimateLabel: 'Kosztorys',
    invoiceLabel: 'Faktura',
    receiptLabel: 'Potwierdzenie zapłaty',
    issueDate: 'Data wystawienia',
    validUntil: 'Ważne do',
    dueDate: 'Termin płatności',
    paidOn: 'Opłacono',
    currency: 'Waluta',
    fromSource: 'Z',
    preparedFor: 'Przygotowano dla',
    billTo: 'Nabywca',
    serviceLocation: 'Miejsce usługi',
    onFile: 'W aktach',
    taxNumber: 'NIP',
    description: 'Opis',
    qtyHrs: 'Ilość/Godz',
    unitPrice: 'Cena jedn.',
    amount: 'Kwota',
    taxExempt: 'Zwolnione z VAT',
    subtotal: 'Suma netto',
    discount: 'Rabat',
    includesTax: (label, rate) => `Zawiera ${label} (${rate}%)`,
    taxInclusiveBadge: 'Ceny brutto',
    invoiceTotal: 'Suma faktury',
    depositPaid: 'Zaliczka / Zapłacono',
    balanceDue: 'Pozostało do zapłaty',
    totalDue: 'Do zapłaty',
    totalPaid: 'Zapłacono łącznie',
    quotedTotal: 'Suma wyceny',
    estimatedTotal: 'Szacowana suma',
    notesAndTerms: 'Uwagi i warunki',
    paidInFullBanner: 'Płatność otrzymana — Opłacono w całości',
    paidInFullBody: (amount, num, date) =>
      `Dziękujemy za płatność w wysokości ${amount} za Fakturę #${num}. Zaksięgowano ${date}. Zachowaj to potwierdzenie w swojej dokumentacji.`,
    customerApprovalHeading: 'Akceptacja i podpis klienta',
    approvedBy: 'Zaakceptował',
    signedOn: 'Podpisano',
    blankSignatureTitle: 'Akceptacja i podpis klienta',
    blankSignatureHint: 'Podpisując poniżej, akceptujesz zakres usług oraz ceny podane powyżej.',
    blankSignatureLine: 'Podpis klienta',
    blankDateLine: 'Data',
    howToPay: 'Jak zapłacić',
    scanToPay: 'Zeskanuj i zapłać',
    payReferenceNote: (amount, num) =>
      `Prosimy o sprawdzenie kwoty do zapłaty (${amount}) i podanie #${num} w tytule przelewu.`,
    photoNotice: (count) =>
      `Zobacz załączone zdjęcia z realizacji (${count}) na kolejnych stronach.`,
    photoAppendixTitle: 'Zdjęcia z realizacji',
    photoAppendixSubtitle: (s, e, t) => `Zdjęcia ${s}–${e} z ${t}`,
    pageOf: (p, t) => `Strona ${p} z ${t}`,
    statusDraft: 'SZKIC',
    statusSent: 'WYSŁANO',
    statusApproved: 'ZAAKCEPTOWANO',
    statusConverted: 'ZAFACTUROWANO',
    statusUnpaid: 'NIEOPŁACONA',
    statusPaid: 'OPŁACONA',
    statusOverdue: 'PO TERMINIE',
    statusPaidInFull: 'OPŁACONO W CAŁOŚCI',
    greeting: (name) => `Dzień dobry ${name || ''},`.replace(' ,', ','),
    emailIntroQuote: (docLabel, num, sender) =>
      `Przesyłamy ${docLabel.toLowerCase()} (#${num}) od ${sender} do wglądu i akceptacji.`,
    emailIntroInvoice: (num, sender) =>
      `Przesyłamy fakturę (#${num}) od ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `Dziękujemy za płatność! Poniżej znajduje się potwierdzenie zapłaty za Fakturę #${num} od ${sender}.`,
    emailSummaryHeading: 'Podsumowanie pozycji:',
    emailClosingStandard:
      'W razie pytań prosimy o odpowiedź na tę wiadomość.',
    emailClosingReceipt:
      'Dziękujemy za współpracę. Prosimy o zachowanie tego potwierdzenia.',
    emailSignoff: 'Pozdrawiamy,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Przypomnienie o płatności: Faktura #${num} (${days} dni po terminie) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Przypomnienie o płatności: Faktura #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `Uprzejmie przypominamy, że termin płatności Faktury #${num} (${dueDate}) minął ${days} dni temu. Pozostała kwota do zapłaty: ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `Uprzejmie przypominamy o zbliżającym się terminie płatności Faktury #${num} (${dueDate}) na kwotę ${amount}.`,
    reminderClosing:
      'Jeśli płatność została już dokonana, prosimy zignorować tę wiadomość. Dziękujemy!',
  },

  sv: {
    quoteHeading: 'OFFERT',
    estimateHeading: 'KOSTNADSFÖRSLAG',
    invoiceHeading: 'FAKTURA',
    receiptHeading: 'KVITTO',
    quoteLabel: 'Offert',
    estimateLabel: 'Kostnadsförslag',
    invoiceLabel: 'Faktura',
    receiptLabel: 'Kvitto',
    issueDate: 'Utfärdandedatum',
    validUntil: 'Giltig till',
    dueDate: 'Förfallodatum',
    paidOn: 'Betald den',
    currency: 'Valuta',
    fromSource: 'Från',
    preparedFor: 'Framtagen för',
    billTo: 'Faktureras till',
    serviceLocation: 'Arbetsplats',
    onFile: 'Registrerad',
    taxNumber: 'Momsreg.nr',
    description: 'Beskrivning',
    qtyHrs: 'Antal/Tim',
    unitPrice: 'Á-pris',
    amount: 'Belopp',
    taxExempt: 'Momsfri',
    subtotal: 'Delsumma',
    discount: 'Rabatt',
    includesTax: (label, rate) => `Inkl. ${label} (${rate}%)`,
    taxInclusiveBadge: 'Inkl. moms',
    invoiceTotal: 'Fakturabelopp',
    depositPaid: 'Förskott / Betalt',
    balanceDue: 'Att betala',
    totalDue: 'Totalt att betala',
    totalPaid: 'Totalt betalt',
    quotedTotal: 'Offertsumma',
    estimatedTotal: 'Beräknad summa',
    notesAndTerms: 'Villkor & anteckningar',
    paidInFullBanner: 'Betalning mottagen — Betald i sin helhet',
    paidInFullBody: (amount, num, date) =>
      `Tack för din betalning på ${amount} för Faktura #${num}. Registrerad ${date}. Spara detta kvitto för din bokföring.`,
    customerApprovalHeading: 'Kundgodkännande & signatur',
    approvedBy: 'Godkänd av',
    signedOn: 'Signerad den',
    blankSignatureTitle: 'Kundgodkännande & signatur',
    blankSignatureHint: 'Genom att signera nedan godkänner du arbetet och priserna ovan.',
    blankSignatureLine: 'Kundens signatur',
    blankDateLine: 'Datum',
    howToPay: 'Betalningsinformation',
    scanToPay: 'Skanna för att betala',
    payReferenceNote: (amount, num) =>
      `Kontrollera beloppet att betala (${amount}) och ange #${num} som referens.`,
    photoNotice: (count) =>
      `Se bifogade arbetsplatsfoton (${count} foto${count === 1 ? '' : 'n'}) på följande sidor.`,
    photoAppendixTitle: 'Arbetsplats- & referensfoton',
    photoAppendixSubtitle: (s, e, t) => `Foton ${s}–${e} av ${t}`,
    pageOf: (p, t) => `Sida ${p} av ${t}`,
    statusDraft: 'UTKAST',
    statusSent: 'SKICKAD',
    statusApproved: 'GODKÄND',
    statusConverted: 'FAKTURERAD',
    statusUnpaid: 'OBETALD',
    statusPaid: 'BETALD',
    statusOverdue: 'FÖRFALLEN',
    statusPaidInFull: 'FULLT BETALD',
    greeting: (name) => `Hej ${name || ''},`.replace(' ,', ','),
    emailIntroQuote: (docLabel, num, sender) =>
      `Här kommer ditt ${docLabel.toLowerCase()} (#${num}) från ${sender} för granskning och godkännande.`,
    emailIntroInvoice: (num, sender) =>
      `Här kommer din faktura (#${num}) från ${sender}.`,
    emailIntroReceipt: (num, sender) =>
      `Tack för din betalning! Här kommer ditt kvitto för Faktura #${num} från ${sender}.`,
    emailSummaryHeading: 'Sammanfattning:',
    emailClosingStandard:
      'Svara gärna på detta mejl om du har några frågor.',
    emailClosingReceipt:
      'Tack för förtroendet. Spara gärna detta kvitto för din bokföring.',
    emailSignoff: 'Med vänliga hälsningar,',
    reminderSubjectOverdue: (num, sender, amount, days) =>
      `Betalningspåminnelse: Faktura #${num} (${days} dagar förfallen) — ${amount} | ${sender}`,
    reminderSubjectUpcoming: (num, sender, amount) =>
      `Vänlig påminnelse: Faktura #${num} — ${amount} | ${sender}`,
    reminderIntroOverdue: (num, days, dueDate, amount) =>
      `En vänlig påminnelse om att Faktura #${num} (förfallodatum ${dueDate}) är ${days} dag${days === 1 ? '' : 'ar'} försenad med ett saldo på ${amount}.`,
    reminderIntroUpcoming: (num, dueDate, amount) =>
      `En vänlig påminnelse om Faktura #${num} (förfallodatum ${dueDate}) på ${amount}.`,
    reminderClosing:
      'Om du redan har betalat kan du bortse från detta meddelande. Tack!',
  },
};

export function normalizeDocLanguage(value?: string): DocumentLanguage {
  if (value && value in TRANSLATIONS) {
    return value as DocumentLanguage;
  }
  return 'en';
}

export function getDocTranslations(lang?: DocumentLanguage | string): DocTranslations {
  return TRANSLATIONS[normalizeDocLanguage(lang)];
}

export function getLanguageOption(lang?: DocumentLanguage | string): DocumentLanguageOption {
  const code = normalizeDocLanguage(lang);
  return DOCUMENT_LANGUAGES.find((l) => l.code === code) || DOCUMENT_LANGUAGES[0];
}

const AUTHORIZED_SIGNATURE_LABELS: Record<DocumentLanguage, string> = {
  en: 'Authorized Signature',
  fr: 'Signature autorisée',
  es: 'Firma autorizada',
  cy: 'Llofnod Awdurdodedig',
  de: 'Unterschrift',
  it: 'Firma autorizzata',
  pt: 'Assinatura autorizada',
  nl: 'Handtekening',
  pl: 'Podpis upoważniony',
  sv: 'Behörig underskrift',
};

export function getAuthorizedSignatureLabel(lang?: DocumentLanguage | string): string {
  return AUTHORIZED_SIGNATURE_LABELS[normalizeDocLanguage(lang)];
}
