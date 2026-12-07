import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage, getTransactions } from '../api.js';
import { ErrorState, Loading } from '../components/Feedback.jsx';
import TransactionTable from '../components/TransactionTable.jsx';

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTransactions(await getTransactions());
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <div className="page-heading"><div className="eyebrow">ACCOUNT ACTIVITY</div><h1>Transaction history</h1><p>A clear record of every deposit and withdrawal.</p></div>
      <section className="panel table-panel">
        <div className="table-toolbar"><div><h2>All transactions</h2><span>{transactions.length} {transactions.length === 1 ? 'transaction' : 'transactions'}</span></div></div>
        {loading ? <Loading label="Loading transaction history…" /> : error ? <ErrorState message={error} onRetry={load} /> : <TransactionTable transactions={transactions} />}
      </section>
    </>
  );
}

export default Transactions;
