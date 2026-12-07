import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createAccount, getErrorMessage } from '../api.js';
import { Notice } from '../components/Feedback.jsx';
import { formatMoney } from '../components/TransactionTable.jsx';

function CreateAccount() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ customerName: '', email: '', phone: '', accountType: 'SAVINGS', initialDeposit: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const account = await createAccount({ ...form, initialDeposit: form.initialDeposit || '0' });
      navigate(`/accounts/${encodeURIComponent(account.accountNumber)}`, {
        state: { created: `Account ${account.accountNumber} opened with a balance of ${formatMoney(account.balance)}.` },
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-heading"><div className="eyebrow">NEW CUSTOMER</div><h1>Open a bank account</h1><p>Enter the account holder’s details to get started.</p></div>
      <div className="form-layout">
        <form className="panel form-panel" onSubmit={submit}>
          <Notice notice={error ? { type: 'error', message: error } : null} onDismiss={() => setError('')} />
          <div className="form-section-title"><span className="section-number">01</span><div><h2>Customer details</h2><p>Contact information for the new account holder.</p></div></div>
          <div className="field-grid">
            <label className="field full-field"><span>Customer name</span><input name="customerName" value={form.customerName} onChange={update} placeholder="e.g. Alex Morgan" maxLength="100" required /></label>
            <label className="field"><span>Email address</span><input name="email" type="email" value={form.email} onChange={update} placeholder="alex@example.com" maxLength="160" required /></label>
            <label className="field"><span>Phone number</span><input name="phone" type="tel" value={form.phone} onChange={update} placeholder="+1 (555) 000-0000" minLength="7" maxLength="30" required /></label>
          </div>
          <div className="form-section-title second-section"><span className="section-number">02</span><div><h2>Account setup</h2><p>Choose an account type and opening deposit.</p></div></div>
          <div className="field-grid">
            <label className="field"><span>Account type</span><select name="accountType" value={form.accountType} onChange={update}><option value="SAVINGS">Savings account</option><option value="CURRENT">Current account</option></select></label>
            <label className="field"><span>Initial deposit <small>(optional)</small></span><div className="input-prefix"><span>$</span><input name="initialDeposit" type="number" min="0" step="0.01" value={form.initialDeposit} onChange={update} placeholder="0.00" /></div></label>
          </div>
          <div className="form-actions"><Link className="button button-secondary" to="/accounts">Cancel</Link><button className="button button-primary" type="submit" disabled={loading}>{loading ? 'Opening account…' : 'Open account'} <span>→</span></button></div>
        </form>
        <aside className="form-aside"><span className="aside-icon">✳</span><h3>Simple by design.</h3><p>Your account number is generated automatically. All banking operations are recorded in the transaction history.</p><div className="aside-note"><span className="status-dot" /> Your customer data stays in your database.</div></aside>
      </div>
    </>
  );
}

export default CreateAccount;
