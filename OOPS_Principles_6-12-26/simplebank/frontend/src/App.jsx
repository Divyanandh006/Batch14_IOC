import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import Accounts from './pages/Accounts.jsx';
import CreateAccount from './pages/CreateAccount.jsx';
import MoneyPage from './pages/MoneyPage.jsx';
import Transactions from './pages/Transactions.jsx';

const navigation = [
  { label: 'Overview', path: '/', icon: '◫' },
  { label: 'All accounts', path: '/accounts', icon: '▤' },
  { label: 'Create account', path: '/accounts/new', icon: '+' },
  { label: 'Deposit money', path: '/deposit', icon: '↓' },
  { label: 'Withdraw money', path: '/withdraw', icon: '↑' },
  { label: 'Transactions', path: '/transactions', icon: '↔' },
];

const pageTitles = {
  '/': 'Overview',
  '/accounts': 'All accounts',
  '/accounts/new': 'Create account',
  '/deposit': 'Deposit money',
  '/withdraw': 'Withdraw money',
  '/transactions': 'Transaction history',
};

function App() {
  const { pathname } = useLocation();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/" aria-label="SimpleBank home">
          <span className="brand-mark">S</span>
          <span>simple<span className="brand-light">bank</span></span>
        </NavLink>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="status-dot" />
          <div><strong>Banking operations</strong><small>Connected to your workspace</small></div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>SimpleBank</span><span className="crumb-divider">/</span><strong>{pageTitles[pathname] || 'Account details'}</strong></div>
          <div className="profile-chip"><span className="profile-avatar">SB</span><span>Bank administrator</span></div>
        </header>
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/accounts/new" element={<CreateAccount />} />
            <Route path="/accounts/:accountNumber" element={<Accounts />} />
            <Route path="/deposit" element={<MoneyPage type="deposit" />} />
            <Route path="/withdraw" element={<MoneyPage type="withdraw" />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <footer className="page-footer">SimpleBank <span>·</span> Clear, careful account management</footer>
      </main>
    </div>
  );
}

export default App;
