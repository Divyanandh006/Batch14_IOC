import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { deleteAccount, getAccount, getAccounts, getErrorMessage } from '../api.js';
import { EmptyState, ErrorState, Loading, Notice } from '../components/Feedback.jsx';
import { formatMoney } from '../components/TransactionTable.jsx';

function Accounts() {
  const { accountNumber } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(location.state?.created || '');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (accountNumber) {
        setSelected(await getAccount(accountNumber));
      } else {
        setAccounts(await getAccounts(query));
        setSelected(null);
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [accountNumber, query]);

  useEffect(() => { load(); }, [load]);

  const remove = async () => {
    if (!selected || !window.confirm(`Delete account ${selected.accountNumber}? Only zero-balance accounts can be deleted.`)) return;
    try {
      await deleteAccount(selected.accountNumber);
      navigate('/accounts', { state: { deleted: `Account ${selected.accountNumber} was deleted.` } });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  if (accountNumber) {
    return (
      <>
        <div className="page-heading"><Link className="back-link" to="/accounts">← All accounts</Link><div className="eyebrow">ACCOUNT DETAILS</div><h1>{selected?.customerName || 'Account details'}</h1><p>View the details and current balance for this account.</p></div>
        <Notice notice={notice ? { type: 'success', message: notice } : null} onDismiss={() => setNotice('')} />
        {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={load} /> : selected && (
          <section className="account-detail-grid">
            <article className="panel balance-panel"><span className="eyebrow">AVAILABLE BALANCE</span><strong>{formatMoney(selected.balance)}</strong><span className={`type-badge account-type ${selected.accountType.toLowerCase()}`}>{selected.accountType} ACCOUNT</span></article>
            <article className="panel details-panel"><div className="panel-header"><div><div className="eyebrow">ACCOUNT INFORMATION</div><h2>Personal details</h2></div></div><dl className="details-list"><div><dt>Account number</dt><dd className="mono">{selected.accountNumber}</dd></div><div><dt>Customer name</dt><dd>{selected.customerName}</dd></div><div><dt>Email address</dt><dd>{selected.email}</dd></div><div><dt>Phone number</dt><dd>{selected.phone}</dd></div><div><dt>Account type</dt><dd>{selected.accountType === 'SAVINGS' ? 'Savings' : 'Current'}</dd></div></dl><div className="detail-actions"><Link className="button button-primary" to="/deposit">Make a deposit</Link><button className="button button-danger" onClick={remove}>Delete account</button></div></article>
          </section>
        )}
      </>
    );
  }

  return (
    <>
      <div className="page-heading heading-row"><div><div className="eyebrow">CUSTOMER DIRECTORY</div><h1>All accounts</h1><p>Manage your bank accounts and customer details.</p></div><Link className="button button-primary" to="/accounts/new"><span>＋</span> Create account</Link></div>
      <Notice notice={location.state?.deleted ? { type: 'success', message: location.state.deleted } : null} onDismiss={() => navigate(location.pathname, { replace: true, state: {} })} />
      <section className="panel table-panel">
        <div className="table-toolbar"><div><h2>Account directory</h2><span>{accounts.length} {accounts.length === 1 ? 'account' : 'accounts'}</span></div><label className="search-field"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or account no." aria-label="Search accounts" /></label></div>
        {loading ? <Loading label="Loading accounts…" /> : error ? <ErrorState message={error} onRetry={load} /> : accounts.length === 0 ? <EmptyState title={query ? 'No matching accounts' : 'No accounts yet'} message={query ? 'Try another account number or customer name.' : 'Create the first account to see it in this directory.'} /> : (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>Account number</th><th>Customer</th><th>Email</th><th>Type</th><th className="align-right">Balance</th><th aria-label="Details" /></tr></thead><tbody>{accounts.map((account) => <tr key={account.accountNumber}><td className="mono">{account.accountNumber}</td><td className="customer-cell">{account.customerName}</td><td className="muted-cell">{account.email}</td><td><span className={`type-badge account-type ${account.accountType.toLowerCase()}`}>{account.accountType}</span></td><td className="align-right amount-cell">{formatMoney(account.balance)}</td><td><Link className="row-link" to={`/accounts/${encodeURIComponent(account.accountNumber)}`} aria-label={`View ${account.customerName}'s account`}>→</Link></td></tr>)}</tbody></table></div>
        )}
      </section>
    </>
  );
}

export default Accounts;
