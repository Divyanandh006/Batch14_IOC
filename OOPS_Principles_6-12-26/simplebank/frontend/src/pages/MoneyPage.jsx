import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getAccount, getErrorMessage, submitMoney } from '../api.js';
import { Notice } from '../components/Feedback.jsx';
import { formatMoney } from '../components/TransactionTable.jsx';

function MoneyPage({ type }) {
  const isDeposit = type === 'deposit';
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState(null);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const findAccount = async (event) => {
    event.preventDefault();
    setError('');
    setNotice(null);
    setLoading(true);
    try {
      setAccount(await getAccount(accountNumber.trim()));
    } catch (requestError) {
      setAccount(null);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const transact = async (event) => {
    event.preventDefault();
    setError('');
    setNotice(null);
    setLoading(true);
    try {
      const result = await submitMoney(type, { accountNumber: account.accountNumber, amount });
      const updated = await getAccount(account.accountNumber);
      setAccount(updated);
      setNotice({ type: 'success', message: `${isDeposit ? 'Deposit' : 'Withdrawal'} of ${formatMoney(result.amount)} completed. New balance: ${formatMoney(updated.balance)}.` });
      setAmount('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-heading"><div className="eyebrow">{isDeposit ? 'ADD FUNDS' : 'MOVE FUNDS'}</div><h1>{isDeposit ? 'Deposit money' : 'Withdraw money'}</h1><p>{isDeposit ? 'Add money to a customer’s account securely.' : 'Withdraw from an account with sufficient funds.'}</p></div>
      <div className="form-layout money-layout">
        <section className="panel form-panel money-panel">
          <Notice notice={notice} onDismiss={() => setNotice(null)} />
          <Notice notice={error ? { type: 'error', message: error } : null} onDismiss={() => setError('')} />
          {!account ? (
            <form onSubmit={findAccount}>
              <div className="form-section-title"><span className="section-number">01</span><div><h2>Find an account</h2><p>Enter the account number to continue.</p></div></div>
              <label className="field full-field"><span>Account number</span><input value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} placeholder="e.g. 8D0123456789" required /></label>
              <div className="form-actions"><Link className="button button-secondary" to="/accounts">Cancel</Link><button className="button button-primary" disabled={loading}>{loading ? 'Looking up…' : 'Find account'} <span>→</span></button></div>
            </form>
          ) : (
            <form onSubmit={transact}>
              <div className="form-section-title"><span className="section-number">01</span><div><h2>Confirm account</h2><p>Review the customer before making a transaction.</p></div></div>
              <div className="account-confirm"><span className="profile-avatar">{account.customerName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><div><strong>{account.customerName}</strong><span className="mono">{account.accountNumber}</span></div><button type="button" className="change-link" onClick={() => setAccount(null)}>Change</button></div>
              <div className="available-balance"><span>Current balance</span><strong>{formatMoney(account.balance)}</strong></div>
              <label className="field full-field"><span>{isDeposit ? 'Deposit' : 'Withdrawal'} amount</span><div className="input-prefix"><span>$</span><input type="number" min="0.01" step="0.01" max={isDeposit ? undefined : account.balance} value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required /></div></label>
              <div className="form-actions"><button type="button" className="button button-secondary" onClick={() => setAccount(null)}>Cancel</button><button className="button button-primary" disabled={loading}>{loading ? 'Processing…' : `Confirm ${isDeposit ? 'deposit' : 'withdrawal'}`} <span>→</span></button></div>
            </form>
          )}
        </section>
        <aside className="form-aside"><span className="aside-icon">{isDeposit ? '↓' : '↑'}</span><h3>{isDeposit ? 'Every deposit counts.' : 'A careful withdrawal.'}</h3><p>{isDeposit ? 'Your account balance and transaction history are updated together.' : 'Withdrawals are checked against the available balance. Accounts cannot go below zero.'}</p><div className="aside-note"><span className="status-dot" /> Securely recorded in your banking ledger.</div></aside>
      </div>
    </>
  );
}

export default MoneyPage;
