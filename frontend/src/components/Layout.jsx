import { NavLink, Outlet } from 'react-router-dom';

const nav = [
  { to: '/',                    label: 'Dashboard',      icon: '▦' },
  { to: '/chart-of-accounts',   label: 'Chart of Accounts', icon: '≡' },
  { to: '/journal',             label: 'Journal Entries', icon: '✎' },
  { to: '/reports/trial-balance', label: 'Trial Balance', icon: '⊞' },
  { to: '/reports/profit-loss',   label: 'Profit & Loss', icon: '↑↓' },
  { to: '/reports/balance-sheet', label: 'Balance Sheet', icon: '⚖' },
  { to: '/reports/ledger',        label: 'Ledger',        icon: '📒' },
  { to: '/reports/day-book',      label: 'Day Book',      icon: '📅' },
];

export default function Layout() {
  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-5 py-4 border-b border-gray-200">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Finance</p>
          <p className="text-base font-semibold text-gray-900 mt-0.5">Accounting</p>
        </div>
        <nav className="flex-1 py-3 overflow-y-auto">
          {nav.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-4 py-2 mx-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`
              }
            >
              <span className="text-base w-5 text-center">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
