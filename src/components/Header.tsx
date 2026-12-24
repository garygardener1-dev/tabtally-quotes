import {
  Cloud,
  CloudAlert,
  CloudCheck,
  CloudOff,
  Crown,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react';
import type { CloudStatus, NavTab } from '../types';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isPro: boolean;
  isTrialActive?: boolean;
  trialDaysRemaining?: number;
  cloudStatus: CloudStatus;
  isOnline: boolean;
  canNativeInstall: boolean;
  onOpenUpgrade: (reason?: string) => void;
  onOpenInstall: () => void;
  onClickCloudStatus: () => void;
  quoteCount: number;
  unpaidInvoiceCount: number;
}

export function Header({
  activeTab,
  onSelectTab,
  isPro,
  isTrialActive = false,
  trialDaysRemaining = 0,
  cloudStatus,
  isOnline,
  canNativeInstall,
  onOpenUpgrade,
  onOpenInstall,
  onClickCloudStatus,
  quoteCount,
  unpaidInvoiceCount,
}: HeaderProps) {
  const navItems: {
    id: NavTab;
    label: string;
    icon: typeof FileText;
    badge?: number;
  }[] = [
    { id: 'quotes', label: 'Quotes', icon: FileText, badge: quoteCount },
    {
      id: 'invoices',
      label: 'Invoices',
      icon: FileSpreadsheet,
      badge: unpaidInvoiceCount > 0 ? unpaidInvoiceCount : undefined,
    },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderCloudIcon = () => {
    if (!isOnline || cloudStatus === 'offline') {
      return {
        icon: <CloudOff className="h-4 w-4 text-slate-400" />,
        title: 'Offline — working from local cache',
        ring: 'border-slate-200 bg-slate-50 text-slate-500',
      };
    }
    if (cloudStatus === 'syncing') {
      return {
        icon: <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />,
        title: 'Syncing backup to Google Drive…',
        ring: 'border-blue-200 bg-blue-50 text-blue-700',
      };
    }
    if (cloudStatus === 'connected') {
      return {
        icon: <CloudCheck className="h-4 w-4 text-emerald-600" />,
        title: 'Google Drive Backup Connected & Synced',
        ring: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      };
    }
    if (cloudStatus === 'needs_refresh') {
      return {
        icon: <RefreshCw className="h-4 w-4 text-blue-600" />,
        title: 'Google Drive linked — tap to refresh & sync now',
        ring: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100',
      };
    }
    if (cloudStatus === 'error') {
      return {
        icon: <CloudAlert className="h-4 w-4 text-amber-600" />,
        title: 'Google Drive Sync needs attention',
        ring: 'border-amber-200 bg-amber-50 text-amber-700',
      };
    }
    return {
      icon: <Cloud className="h-4 w-4 text-slate-500" />,
      title: isPro
        ? 'Google Drive Backup not connected — tap to set up'
        : 'Google Drive Backup (TabTally Pro)',
      ring: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
    };
  };

  const cloudIndicator = renderCloudIcon();

  const renderNavButtons = (idPrefix: string) =>
    navItems.map((item) => {
      const Icon = item.icon;
      const active = activeTab === item.id;
      return (
        <button
          key={item.id}
          type="button"
          id={`${idPrefix}-${item.id}`}
          onClick={() => onSelectTab(item.id)}
          className={`flex shrink-0 items-center gap-1.5 xl:gap-2 rounded-lg px-3 xl:px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-all ${
            active
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{item.label}</span>
          {item.badge !== undefined && (
            <span
              className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                active
                  ? 'bg-blue-100 text-blue-800'
                  : item.id === 'invoices'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-200/80 text-slate-600'
              }`}
            >
              {item.badge}
            </span>
          )}
        </button>
      );
    });

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md pt-safe">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-3">
        {/* Brand Logo */}
        <button
          type="button"
          id="brand-home-btn"
          onClick={() => onSelectTab('quotes')}
          className="flex shrink-0 items-center gap-2 sm:gap-2.5 text-left group whitespace-nowrap"
        >
          <img
            src="/icons/icon-192.png"
            alt="TabTally Quotes logo"
            className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl shadow-sm ring-1 ring-slate-900/10 object-cover transition-transform group-hover:scale-[1.03]"
          />
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
                TabTally
              </span>
              <span className="rounded-md bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Quotes
              </span>
            </div>
            <p className="hidden sm:block text-[11px] font-medium text-slate-500">
              Quote &amp; Invoice PWA
            </p>
          </div>
        </button>

        {/* Wide Desktop Inline Nav Tabs (>= 1024px) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex shrink-0 items-center gap-1 rounded-xl bg-slate-100/90 p-1"
        >
          {renderNavButtons('nav-desktop')}
        </nav>

        {/* Right Status & Action Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Subtle Cloud Backup Status Icon */}
          <button
            type="button"
            id="header-cloud-status-btn"
            onClick={onClickCloudStatus}
            title={cloudIndicator.title}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-all ${cloudIndicator.ring}`}
          >
            {cloudIndicator.icon}
            <span className="hidden xl:inline">
              {!isOnline
                ? 'Offline'
                : cloudStatus === 'connected'
                ? 'Backed Up'
                : cloudStatus === 'needs_refresh'
                ? 'Tap to Sync'
                : cloudStatus === 'syncing'
                ? 'Syncing'
                : 'Backup'}
            </span>
          </button>

          {/* Install App Guide Button */}
          <button
            type="button"
            id="header-install-btn"
            onClick={onOpenInstall}
            title="Install TabTally Quotes on iOS, Android, or Desktop"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50 hover:border-slate-300"
          >
            <Download className="h-4 w-4 text-blue-600 shrink-0" />
            <span className="hidden sm:inline">
              {canNativeInstall ? 'Install' : 'Install App'}
            </span>
          </button>

          {/* Go Pro / Trial / Pro Active Badge */}
          {isPro ? (
            <button
              type="button"
              id="header-pro-active-btn"
              onClick={() => onOpenUpgrade()}
              title="TabTally Pro Active"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 sm:px-3 py-2 text-xs font-bold text-emerald-800 whitespace-nowrap transition-colors hover:bg-emerald-100"
            >
              <Crown className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>PRO</span>
            </button>
          ) : isTrialActive ? (
            <button
              type="button"
              id="header-trial-badge-btn"
              onClick={() => onOpenUpgrade()}
              title={`30-Day Free Trial: ${trialDaysRemaining} day(s) remaining — all features unlocked`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-2.5 sm:px-3 py-2 text-xs font-bold text-blue-800 whitespace-nowrap transition-colors hover:bg-blue-100"
            >
              <Crown className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Trial &bull; {trialDaysRemaining}d</span>
            </button>
          ) : (
            <button
              type="button"
              id="header-go-pro-btn"
              onClick={() => onOpenUpgrade()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-2.5 sm:px-3 py-2 text-xs font-bold text-slate-950 whitespace-nowrap shadow-sm transition-all hover:from-amber-500 hover:to-amber-600 active:scale-[0.98]"
            >
              <Crown className="h-4 w-4 text-slate-950 shrink-0" />
              <span>Subscribe</span>
            </button>
          )}
        </div>
      </div>

      {/* Tablet / Split-Screen Dedicated Nav Row (768px - 1023px) so logo & tabs never overlap */}
      <div className="hidden md:flex lg:hidden justify-center border-t border-slate-100 px-4 py-2 bg-white/95">
        <nav
          aria-label="Tablet Navigation"
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
        >
          {renderNavButtons('nav-tablet')}
        </nav>
      </div>
    </header>
  );
}
