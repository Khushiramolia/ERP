import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout           from './components/Layout';
import Dashboard        from './pages/Dashboard';
import ChartOfAccounts  from './pages/ChartOfAccounts';
import JournalEntries   from './pages/JournalEntries';
import JournalDetail    from './pages/JournalDetail';
import NewJournalEntry  from './pages/NewJournalEntry';
import TrialBalance     from './pages/TrialBalance';
import ProfitLoss       from './pages/ProfitLoss';
import BalanceSheet     from './pages/BalanceSheet';
import Ledger           from './pages/Ledger';
import DayBook          from './pages/DayBook';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index                          element={<Dashboard />} />
          <Route path="chart-of-accounts"       element={<ChartOfAccounts />} />
          <Route path="journal"                 element={<JournalEntries />} />
          <Route path="journal/new"             element={<NewJournalEntry />} />
          <Route path="journal/:id"             element={<JournalDetail />} />
          <Route path="reports/trial-balance"   element={<TrialBalance />} />
          <Route path="reports/profit-loss"     element={<ProfitLoss />} />
          <Route path="reports/balance-sheet"   element={<BalanceSheet />} />
          <Route path="reports/ledger"          element={<Ledger />} />
          <Route path="reports/day-book"        element={<DayBook />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
