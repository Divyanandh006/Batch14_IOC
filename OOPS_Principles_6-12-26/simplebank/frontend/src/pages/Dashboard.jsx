import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard, getErrorMessage } from '../api.js';
import { ErrorState, Loading } from '../components/Feedback.jsx';
import TransactionTable, { formatMoney } from '../components/TransactionTable.jsx';

function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getDashboard());
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <div className="page-heading heading-row">
        <div><div className="eyebrow">YOUR BANK AT A GLANCE</div><h1>Good banking starts here.</h1><p>Stay on top of your accounts and recent activity.</p></div>
        <Link className="button button-primary" to="/accounts/new"><span>＋</span> Open an account</Link>
      </div>
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={load} /> : (
        <>
          <section className="stat-grid" aria-label="Banking summary">
            <article className="stat-card">
              <div className="stat-card-top"><span className="stat-icon blue">▤</span><span className="stat-caption">ACCOUNTS</span></div>
              <strong className="stat-number">{data.totalAccounts.toLocaleString()}</strong>
              <span className="stat-foot">Total open bank accounts</span>
            </article>
            <article className="stat-card featured-stat">
              <div className="stat-card-top"><span className="stat-icon pale">＄</span><span className="stat-caption">TOTAL BALANCE</span></div>
              <strong className="stat-number">{formatMoney(data.totalBalance)}</strong>
              <span className="stat-foot">Combined customer balances</span>
            </article>
            <article className="stat-card">
              <div className="stat-card-top"><span className="stat-icon green">↔</span><span className="stat-caption">TRANSACTIONS</span></div>
              <strong className="stat-number">{data.totalTransactions.toLocaleString()}</strong>
              <span className="stat-foot">Recorded deposits and withdrawals</span>
            </article>
          </section>
          <section className="panel recent-panel">
            <div className="panel-header"><div><div className="eyebrow">LATEST ACTIVITY</div><h2>Recent transactions</h2></div><Link className="text-link" to="/transactions">View all <span>→</span></Link></div>
            <TransactionTable transactions={data.recentTransactions} compact />
          </section>
        </>
      )}
    </>
  );
}

export default Dashboard;
