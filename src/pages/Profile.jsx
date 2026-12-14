import { useState } from 'react';
import { useAuth } from '../auth';
import { uid, update, useDb } from '../store';

const TABS = ['Personal', 'Bank Details', 'Identity Proof'];
const PERSONAL = [['fullName', 'Full name'], ['email', 'Email'], ['phone', 'Phone'], ['dob', 'Date of birth', 'date'], ['address', 'Address']];
const BANK = [['bankName', 'Bank name'], ['accountHolder', 'Account holder'], ['accountNo', 'Account number'], ['ifsc', 'IFSC / SWIFT'], ['branch', 'Branch']];
const IDENT = [['type', 'ID type (Aadhaar, PAN, Passport...)'], ['number', 'ID number'], ['issuedOn', 'Issued on', 'date'], ['expiresOn', 'Expires on', 'date']];

// Reusable add/delete list editor for array sections (banks, identities)
function ListEditor({ userId, field, fields }) {
  const user = useDb().users.find((u) => u.id === userId);
  const [f, setF] = useState({});
  const add = (e) => {
    e.preventDefault();
    update((d) => d.users.find((u) => u.id === userId)[field].push({ id: uid(), ...f }));
    setF({});
  };
  const del = (id) => update((d) => { const u = d.users.find((x) => x.id === userId); u[field] = u[field].filter((i) => i.id !== id); });
  return (
    <>
      <form className="card row" onSubmit={add}>
        {fields.map(([k, label, type]) => (
          <input key={k} required type={type || 'text'} placeholder={label} title={label} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        ))}
        <button className="primary">Add</button>
      </form>
      <div className="card"><table>
        <thead><tr>{fields.map(([k, l]) => <th key={k}>{l}</th>)}<th /></tr></thead>
        <tbody>{user[field].map((i) => (
          <tr key={i.id}>{fields.map(([k]) => <td key={k}>{i[k]}</td>)}<td className="r"><button onClick={() => del(i.id)}>Del</button></td></tr>
        ))}</tbody></table></div>
    </>
  );
}

function PersonalForm({ userId }) {
  const user = useDb().users.find((u) => u.id === userId);
  const [p, setP] = useState(user.personal);
  const save = (e) => { e.preventDefault(); update((d) => { d.users.find((u) => u.id === userId).personal = p; }); alert('Saved'); };
  return (
    <form className="card col" onSubmit={save}>
      {PERSONAL.map(([k, label, type]) => (
        <label key={k}>{label}<input type={type || 'text'} value={p[k] || ''} onChange={(e) => setP({ ...p, [k]: e.target.value })} /></label>
      ))}
      <button className="primary">Save</button>
    </form>
  );
}

export default function Profile() {
  const { userId } = useAuth();
  const [tab, setTab] = useState(0);
  return (
    <>
      <h1>User management</h1>
      <div className="tabs">{TABS.map((t, i) => <button key={t} className={i === tab ? 'active' : ''} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 0 && <PersonalForm userId={userId} />}
      {tab === 1 && <ListEditor userId={userId} field="banks" fields={BANK} />}
      {tab === 2 && <ListEditor userId={userId} field="identities" fields={IDENT} />}
    </>
  );
}
