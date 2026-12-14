import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth';
import { CATEGORIES, money, uid, update, useDb } from '../store';

const blank = (cat) => ({ id: '', title: '', amount: '', date: new Date().toISOString().slice(0, 10), sub: CATEGORIES[cat].subs[0], notes: '' });

export default function Expenses() {
  const { cat } = useParams();
  const { userId } = useAuth();
  const cfg = CATEGORIES[cat];
  const rows = useDb().expenses.filter((e) => e.userId === userId && e.category === cat)
    .sort((a, b) => b.date.localeCompare(a.date));
  const [form, setForm] = useState(blank(cat));
  const [lastCat, setLastCat] = useState(cat);
  if (lastCat !== cat) { setLastCat(cat); setForm(blank(cat)); } // reset form when switching category
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function save(e) {
    e.preventDefault();
    const rec = { ...form, amount: Number(form.amount), userId, category: cat };
    update((d) => {
      if (rec.id) d.expenses = d.expenses.map((x) => (x.id === rec.id ? rec : x));
      else d.expenses.push({ ...rec, id: uid() });
    });
    setForm(blank(cat));
  }
  const remove = (id) => confirm('Delete this entry?') && update((d) => { d.expenses = d.expenses.filter((x) => x.id !== id); });

  return (
    <>
      <h1>{cfg.label} expenses</h1>
      <form className="card row" onSubmit={save}>
        <input type="date" required value={form.date} onChange={set('date')} />
        <select value={form.sub} onChange={set('sub')}>{cfg.subs.map((s) => <option key={s}>{s}</option>)}</select>
        <input required placeholder="Title" value={form.title} onChange={set('title')} />
        <input required type="number" min="0" step="0.01" placeholder="Amount" value={form.amount} onChange={set('amount')} />
        <input placeholder="Notes" value={form.notes} onChange={set('notes')} />
        <button className="primary">{form.id ? 'Update' : 'Add'}</button>
        {form.id && <button type="button" onClick={() => setForm(blank(cat))}>Cancel</button>}
      </form>
      <div className="card">
        <table>
          <thead><tr><th>Date</th><th>Type</th><th>Title</th><th>Notes</th><th className="r">Amount</th><th /></tr></thead>
          <tbody>{rows.map((e) => (
            <tr key={e.id}><td>{e.date}</td><td>{e.sub}</td><td>{e.title}</td><td>{e.notes}</td><td className="r">{money(e.amount)}</td>
              <td className="r"><button onClick={() => setForm({ ...e, amount: String(e.amount) })}>Edit</button> <button onClick={() => remove(e.id)}>Del</button></td></tr>
          ))}</tbody>
          <tfoot><tr><td colSpan="4"><b>Total</b></td><td className="r"><b>{money(rows.reduce((s, e) => s + e.amount, 0))}</b></td><td /></tr></tfoot>
        </table>
      </div>
    </>
  );
}
