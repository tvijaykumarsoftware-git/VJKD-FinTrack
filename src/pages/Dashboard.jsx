import { useAuth } from '../auth';
import { CATEGORIES, money, useDb } from '../store';
import { TablePagination, TableToolbar, useTableData } from '../components/TableControls';

export default function Dashboard() {
  const { userId } = useAuth();
  const mine = useDb().expenses.filter((e) => e.userId === userId);
  const total = mine.reduce((s, e) => s + e.amount, 0);
  const month = new Date().toISOString().slice(0, 7);
  const thisMonth = mine.filter((e) => e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0);
  const by = Object.keys(CATEGORIES).map((k) => ({
    k, label: CATEGORIES[k].label, sum: mine.filter((e) => e.category === k).reduce((s, e) => s + e.amount, 0),
  }));
  const max = Math.max(1, ...by.map((b) => b.sum));
  const recent = mine.map((expense) => ({ ...expense, categoryLabel: CATEGORIES[expense.category].label }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const table = useTableData(recent, ['date', 'categoryLabel', 'title', 'sub', 'amount'], 'categoryLabel');
  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid">
        <div className="card"><small>Total expenses</small><h2>{money(total)}</h2></div>
        <div className="card"><small>This month</small><h2>{money(thisMonth)}</h2></div>
        <div className="card"><small>Entries</small><h2>{mine.length}</h2></div>
      </div>
      <div className="card"><h3>By category</h3>
        {by.map((b) => (
          <div className="bar-row" key={b.k}><span>{b.label}</span>
            <div className="bar"><i style={{ width: `${(b.sum / max) * 100}%` }} /></div><b>{money(b.sum)}</b></div>
        ))}
      </div>
      <div className="card"><h3>Recent</h3>
        <TableToolbar table={table} filterLabel="Category" />
        <table><thead><tr><th>Date</th><th>Category</th><th>Title</th><th className="r">Amount</th></tr></thead><tbody>{table.pageRows.map((e) => (
          <tr key={e.id}><td>{e.date}</td><td>{e.categoryLabel} / {e.sub}</td><td>{e.title}</td><td className="r">{money(e.amount)}</td></tr>
        ))}{table.filteredRows.length === 0 && <tr><td colSpan="4">No matching expenses.</td></tr>}</tbody></table>
        <TablePagination table={table} />
      </div>
    </>
  );
}
