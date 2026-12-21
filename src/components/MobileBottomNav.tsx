import { FileSpreadsheet, FileText, Settings, Users } from 'lucide-react';
import type { NavTab } from '../types';

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unpaidInvoiceCount: number;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  unpaidInvoiceCount,
}: MobileBottomNavProps) {
  const items: { id: NavTab; label: string; icon: typeof FileText; dot?: boolean }[] = [
    { id: 'quotes', label: 'Quotes', icon: FileText },
    {
      id: 'invoices',
      label: 'Invoices',
      icon: FileSpreadsheet,
      dot: unpaidInvoiceCount > 0,
    },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe"
    >
      <div className="grid grid-cols-4 px-2 pt-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              id={`nav-mobile-${item.id}`}
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 transition-colors ${
                active
                  ? 'text-blue-700 bg-blue-50/70'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {item.dot && (
                  <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                )}
              </div>
              <span className="text-[11px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
