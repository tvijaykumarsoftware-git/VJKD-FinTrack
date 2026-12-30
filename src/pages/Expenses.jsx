import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth';
import { CATEGORIES, money, uid, update, useDb } from '../store';
import Swal from 'sweetalert2';
import { TablePagination, TableToolbar, useTableData } from '../components/TableControls';

const blank = (cat) => ({ id: '', title: '', amount: '', date: new Date().toISOString().slice(0, 10), sub: CATEGORIES[cat].subs[0], notes: '' });

function ExpenseIcon({ name }) {
  const paths = {
    add: <path d="M12 5v14m-7-7h14" />,
    edit: <><path d="m15 5 4 4" /><path d="m4 20 4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z" /></>,
    delete: <><path d="M3 6h18m-2 0-.9 14H5.9L5 6m3 0V4h8v2" /><path d="M10 10v6m4-6v6" /></>,
    save: <><path d="M5 3h12l4 4v14H3V3z" /><path d="M7 3v6h10V3M7 21v-8h10v8" /></>,
  };
  return <svg className="expense-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function Expenses() {
  const { cat } = useParams();
  const { userId } = useAuth();
  const cfg = CATEGORIES[cat];
  const usesEnhancedActions = ['personal', 'travel', 'house', 'bank', 'property', 'other'].includes(cat);
  const expenseNoun = `${cfg.label.toLowerCase()} expense`;
  const rows = useDb().expenses.filter((e) => e.userId === userId && e.category === cat)
    .sort((a, b) => b.date.localeCompare(a.date));
  const table = useTableData(rows, ['date', 'sub', 'title', 'notes', 'amount'], 'sub');
  const [form, setForm] = useState(blank(cat));
  const [lastCat, setLastCat] = useState(cat);
  if (lastCat !== cat) { setLastCat(cat); setForm(blank(cat)); } // reset form when switching category
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    const rec = { ...form, amount: Number(form.amount), userId, category: cat };
    update((d) => {
      if (rec.id) d.expenses = d.expenses.map((x) => (x.id === rec.id ? rec : x));
      else d.expenses.push({ ...rec, id: uid() });
    });
    setForm(blank(cat));
    if (usesEnhancedActions) {
      await Swal.fire({
        icon: 'success',
        title: form.id ? `${cfg.label} expense updated` : `${cfg.label} expense added`,
        text: form.id ? `Your ${expenseNoun} has been updated.` : `Your ${expenseNoun} has been added.`,
      });
    }
  }
  const remove = async (id) => {
    if (usesEnhancedActions) {
      const result = await Swal.fire({
        icon: 'warning',
        title: `Delete this ${expenseNoun}?`,
        text: `This ${expenseNoun} will be permanently removed.`,
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#c92a2a',
        cancelButtonText: 'Cancel',
      });
      if (!result.isConfirmed) return;
      update((d) => { d.expenses = d.expenses.filter((x) => x.id !== id); });
      if (form.id === id) setForm(blank(cat));
      await Swal.fire({ icon: 'success', title: `${cfg.label} expense deleted`, text: `Your ${expenseNoun} has been removed.` });
      return;
    }
    if (confirm('Delete this entry?')) update((d) => { d.expenses = d.expenses.filter((x) => x.id !== id); });
  };

  return (
    <>
      <h1>{cfg.label} expenses</h1>
      <form className="card row" onSubmit={save}>
        <input type="date" required value={form.date} onChange={set('date')} />
        <select value={form.sub} onChange={set('sub')}>{cfg.subs.map((s) => <option key={s}>{s}</option>)}</select>
        <input required placeholder="Title" value={form.title} onChange={set('title')} />
        <input required type="number" min="0" step="0.01" placeholder="Amount" value={form.amount} onChange={set('amount')} />
        <input placeholder="Notes" value={form.notes} onChange={set('notes')} />
        <button className={`primary${usesEnhancedActions ? ' expense-submit' : ''}`}>{usesEnhancedActions && <ExpenseIcon name={form.id ? 'save' : 'add'} />}{form.id ? 'Update' : 'Add'}</button>
        {form.id && <button type="button" onClick={() => setForm(blank(cat))}>Cancel</button>}
      </form>
      <div className="card">
        <TableToolbar table={table} filterLabel="Type" />
        <table>
          <thead><tr><th>Date</th><th>Type</th><th>Title</th><th>Notes</th><th className="r">Amount</th><th>{usesEnhancedActions ? 'Actions' : ''}</th></tr></thead>
          <tbody>{table.pageRows.map((e) => (
            <tr key={e.id}><td>{e.date}</td><td>{e.sub}</td><td>{e.title}</td><td>{e.notes}</td><td className="r">{money(e.amount)}</td>
              <td className={usesEnhancedActions ? 'expense-actions' : 'r'}>
                <button type="button" className={usesEnhancedActions ? 'expense-edit' : ''} aria-label={`Edit ${e.title}`} onClick={() => setForm({ ...e, amount: String(e.amount) })}>{usesEnhancedActions && <ExpenseIcon name="edit" />}Edit</button>{' '}
                <button type="button" className={usesEnhancedActions ? 'expense-delete' : ''} aria-label={`Delete ${e.title}`} onClick={() => remove(e.id)}>{usesEnhancedActions && <ExpenseIcon name="delete" />}{usesEnhancedActions ? 'Delete' : 'Del'}</button>
              </td></tr>
          ))}{table.filteredRows.length === 0 && <tr><td colSpan="6">No matching expenses.</td></tr>}</tbody>
          <tfoot><tr><td colSpan="4"><b>Total</b></td><td className="r"><b>{money(rows.reduce((s, e) => s + e.amount, 0))}</b></td><td /></tr></tfoot>
        </table>
        <TablePagination table={table} />
      </div>
    </>
  );
}
