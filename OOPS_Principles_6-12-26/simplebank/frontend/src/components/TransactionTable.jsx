import { EmptyState } from './Feedback.jsx';

export function formatMoney(value) {
  const [whole = '0', fraction = ''] = String(value ?? '0').split('.');
  const formattedWhole = new Intl.NumberFormat('en-US').format(BigInt(whole));
  return `$${formattedWhole}.${fraction.padEnd(2, '0').slice(0, 2)}`;
}

export function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default function TransactionTable({ transactions, compact = false }) {
  if (!transactions.length) {
    return <EmptyState title="No transactions yet" message="Deposits and withdrawals will appear here once they are recorded." />;
  }
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Transaction</th>
            {!compact && <th>Customer</th>}
            <th>Account number</th>
            <th>Type</th>
            <th className="align-right">Amount</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td><span className="transaction-id">#{transaction.id}</span></td>
              {!compact && <td className="customer-cell">{transaction.customerName}</td>}
              <td className="mono">{transaction.accountNumber}</td>
              <td><span className={`type-badge ${transaction.transactionType.toLowerCase()}`}>{transaction.transactionType === 'DEPOSIT' ? '+' : '−'} {transaction.transactionType}</span></td>
              <td className="align-right amount-cell">{formatMoney(transaction.amount)}</td>
              <td className="muted-cell">{formatDate(transaction.transactionDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
