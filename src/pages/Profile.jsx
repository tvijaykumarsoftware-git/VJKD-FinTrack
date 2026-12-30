import { useState } from 'react';
import { useAuth } from '../auth';
import { sha256, uid, update, useDb } from '../store';
import { createEmptyPersonal, PERSONAL, PersonalFields } from '../personalFields';
import Swal from 'sweetalert2';
import { TablePagination, TableToolbar, useTableData } from '../components/TableControls';

const TABS = ['Personal', 'Bank Details', 'Identity Proof'];
const BANK = [['bankName', 'Bank name'], ['accountHolder', 'Account holder'], ['accountNo', 'Account number'], ['ifsc', 'IFSC / SWIFT'], ['branch', 'Branch']];
const IDENT = [['type', 'ID type', 'select', ['Aadhaar', 'PAN', 'Passport', 'Driving licence']], ['number', 'ID number'], ['issuedOn', 'Issued on', 'date'], ['expiresOn', 'Expires on', 'date']];

const createEmptyBank = () => ({ bankName: '', accountHolder: '', accountNo: '', ifsc: '', branch: '' });

function ActionIcon({ name }) {
  const paths = {
    add: <path d="M12 5v14m-7-7h14" />,
    edit: <><path d="m15 5 4 4" /><path d="m4 20 4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z" /></>,
    delete: <><path d="M3 6h18m-2 0-.9 14H5.9L5 6m3 0V4h8v2" /><path d="M10 10v6m4-6v6" /></>,
  };
  return <svg className="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ListEditor({ userId, field, fields, title, description, recordLabel, emptyMessage }) {
  const user = useDb().users.find((item) => item.id === userId);
  const records = user[field] || [];
  const table = useTableData(records, fields.map(([key]) => key), fields[0][0]);
  const createEmptyRecord = () => Object.fromEntries(fields.map(([key]) => [key, '']));
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyRecord);

  const cancel = () => { setEditingId(null); setFormOpen(false); };
  const openAdd = () => { setEditingId(null); setForm(createEmptyRecord()); setFormOpen(true); };
  const openEdit = (record) => { setEditingId(record.id); setForm({ ...record }); setFormOpen(true); };
  const save = async (e) => {
    e.preventDefault();
    if (fields.some(([key]) => !form[key]?.trim())) {
      await Swal.fire({ icon: 'error', title: 'Required fields missing', text: `Complete all ${title.toLowerCase()} fields before saving.` });
      return;
    }

    const isEditing = editingId !== null;
    if (isEditing) {
      update((d) => {
        const record = d.users.find((item) => item.id === userId)[field].find((item) => item.id === editingId);
        if (record) Object.assign(record, form);
      });
    } else {
      update((d) => d.users.find((item) => item.id === userId)[field].push({ id: uid(), ...form }));
    }
    cancel();
    await Swal.fire({
      icon: 'success',
      title: isEditing ? `${recordLabel} updated` : `${recordLabel} added`,
      text: isEditing ? `The ${recordLabel} has been updated.` : `The ${recordLabel} has been added.`,
    });
  };
  const remove = async (record) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: `Delete ${recordLabel}?`,
      text: `Remove "${record[fields[0][0]]}" ${recordLabel}?`,
      showCancelButton: true,
      confirmButtonText: 'Delete',
      confirmButtonColor: '#c92a2a',
      cancelButtonText: 'Cancel',
    });
    if (!result.isConfirmed) return;

    update((d) => {
      const target = d.users.find((item) => item.id === userId);
      target[field] = target[field].filter((item) => item.id !== record.id);
    });
    if (editingId === record.id) cancel();
    await Swal.fire({ icon: 'success', title: `${recordLabel} deleted`, text: `The ${recordLabel} has been removed.` });
  };

  return (
    <>
      <section className="card record-list-card">
        <div className="record-heading">
          <div><h2>{title}</h2><p>{description}</p></div>
          <button type="button" className="primary add-user-button" onClick={openAdd}><ActionIcon name="add" />Add {recordLabel}</button>
        </div>
        <TableToolbar table={table} filterLabel={fields[0][1]} />
        <div className="user-table-wrap">
          <table className="record-list">
            <thead><tr>{fields.map(([key, label]) => <th key={key}>{label}</th>)}<th>Actions</th></tr></thead>
            <tbody>
              {table.pageRows.map((record) => (
                <tr key={record.id}>
                  {fields.map(([key]) => <td key={key}>{record[key]}</td>)}
                  <td><div className="user-actions">
                    <button type="button" className="user-edit" aria-label={`Edit ${record[fields[0][0]]} ${recordLabel}`} onClick={() => openEdit(record)}><ActionIcon name="edit" />Edit</button>
                    <button type="button" className="user-delete" aria-label={`Delete ${record[fields[0][0]]} ${recordLabel}`} onClick={() => remove(record)}><ActionIcon name="delete" />Delete</button>
                  </div></td>
                </tr>
              ))}
              {table.filteredRows.length === 0 && <tr><td colSpan={fields.length + 1} className="empty-users">{records.length === 0 ? emptyMessage : 'No matching records.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination table={table} />
      </section>
      {formOpen && (
        <form className="card record-form" onSubmit={save}>
          <div className="form-heading"><h2>{editingId ? `Edit ${recordLabel}` : `Add ${recordLabel}`}</h2><p>All fields are required.</p></div>
          {fields.map(([key, label, type, options]) => (
            <label key={key}>
              <span>{label} <span className="required-mark" aria-hidden="true">*</span></span>
              {type === 'select'
                ? <select required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}>
                  <option value="" disabled>Select {label.toLowerCase()}</option>
                  {options.map((option) => <option key={option}>{option}</option>)}
                </select>
                : <input required type={type || 'text'} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}
            </label>
          ))}
          <div className="record-form-actions">
            <button type="button" onClick={cancel}>Cancel</button>
            <button className="primary">{editingId ? 'Save changes' : `Add ${recordLabel}`}</button>
          </div>
        </form>
      )}
    </>
  );
}

function BankEditor({ userId }) {
  const user = useDb().users.find((item) => item.id === userId);
  const banks = user.banks || [];
  const table = useTableData(banks, BANK.map(([key]) => key), BANK[0][0]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyBank);

  const openAdd = () => {
    setEditingId(null);
    setForm(createEmptyBank());
    setFormOpen(true);
  };
  const openEdit = (bank) => {
    setEditingId(bank.id);
    setForm({ ...bank });
    setFormOpen(true);
  };
  const cancel = () => {
    setEditingId(null);
    setFormOpen(false);
  };
  const save = async (e) => {
    e.preventDefault();
    if (BANK.some(([key]) => !form[key]?.trim())) {
      await Swal.fire({ icon: 'error', title: 'Required fields missing', text: 'Complete all bank details before saving.' });
      return;
    }

    const isEditing = editingId !== null;
    if (isEditing) {
      update((d) => {
        const bank = d.users.find((item) => item.id === userId).banks.find((item) => item.id === editingId);
        if (bank) Object.assign(bank, form);
      });
    } else {
      update((d) => d.users.find((item) => item.id === userId).banks.push({ id: uid(), ...form }));
    }
    cancel();
    await Swal.fire({
      icon: 'success',
      title: isEditing ? 'Bank details updated' : 'Bank details added',
      text: isEditing ? 'Your bank details have been updated.' : 'The bank account has been added.',
    });
  };
  const remove = async (bank) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete bank details?',
      text: `Remove the ${bank.bankName} account details?`,
      showCancelButton: true,
      confirmButtonText: 'Delete',
      confirmButtonColor: '#c92a2a',
      cancelButtonText: 'Cancel',
    });
    if (!result.isConfirmed) return;

    update((d) => {
      const target = d.users.find((item) => item.id === userId);
      target.banks = target.banks.filter((item) => item.id !== bank.id);
    });
    if (editingId === bank.id) cancel();
    await Swal.fire({ icon: 'success', title: 'Deleted', text: 'Bank details have been removed.' });
  };

  return (
    <>
      <section className="card record-list-card">
        <div className="record-heading">
          <div>
            <h2>Bank details</h2>
            <p>Manage your saved bank accounts.</p>
          </div>
          <button type="button" className="primary add-user-button" onClick={openAdd}><ActionIcon name="add" />Add bank</button>
        </div>
        <TableToolbar table={table} filterLabel="Bank name" />
        <div className="user-table-wrap">
          <table className="record-list">
            <thead><tr>{BANK.map(([key, label]) => <th key={key}>{label}</th>)}<th>Actions</th></tr></thead>
            <tbody>
              {table.pageRows.map((bank) => (
                <tr key={bank.id}>
                  {BANK.map(([key]) => <td key={key}>{bank[key]}</td>)}
                  <td>
                    <div className="user-actions">
                      <button type="button" className="user-edit" aria-label={`Edit ${bank.bankName} bank details`} onClick={() => openEdit(bank)}><ActionIcon name="edit" />Edit</button>
                      <button type="button" className="user-delete" aria-label={`Delete ${bank.bankName} bank details`} onClick={() => remove(bank)}><ActionIcon name="delete" />Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {table.filteredRows.length === 0 && <tr><td colSpan={BANK.length + 1} className="empty-users">{banks.length === 0 ? 'No bank details added yet.' : 'No matching records.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination table={table} />
      </section>
      {formOpen && (
        <form className="card record-form" onSubmit={save}>
          <div className="form-heading">
            <h2>{editingId ? 'Edit bank details' : 'Add bank details'}</h2>
            <p>All fields are required.</p>
          </div>
          {BANK.map(([key, label]) => (
            <label key={key}>
              <span>{label} <span className="required-mark" aria-hidden="true">*</span></span>
              <input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </label>
          ))}
          <div className="record-form-actions">
            <button type="button" onClick={cancel}>Cancel</button>
            <button className="primary">{editingId ? 'Save changes' : 'Add bank'}</button>
          </div>
        </form>
      )}
    </>
  );
}

function PersonalEditor({ user, onCancel, onSaved }) {
  const [p, setP] = useState({ ...user.personal });
  const save = (e) => {
    e.preventDefault();
    if (PERSONAL.some(([key]) => !p[key]?.trim())) {
      Swal.fire({ icon: 'error', title: 'Required fields missing', text: 'Please complete all personal details before saving.' });
      return;
    }
    update((d) => {
      const target = d.users.find((u) => u.id === user.id);
      if (target) target.personal = p;
    });
    onSaved();
    Swal.fire({ icon: 'success', title: 'Saved', text: `${user.username}'s personal details have been updated.` });
  };
  return (
    <form className="card personal-form" onSubmit={save}>
      <div className="form-heading">
        <h2>Edit personal details</h2>
        <p>Update contact information for {user.username}.</p>
      </div>
      <PersonalFields personal={p} onChange={(key, value) => setP({ ...p, [key]: value })} />
      <div className="form-actions">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button className="primary">Save changes</button>
      </div>
    </form>
  );
}

function AddUserForm({ users, onCancel, onAdded }) {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [personal, setPersonal] = useState(createEmptyPersonal);
  const [saving, setSaving] = useState(false);

  const addUser = async (e) => {
    e.preventDefault();
    const username = credentials.username.trim();
    if (!username || !credentials.password.trim() || PERSONAL.some(([key]) => !personal[key]?.trim())) {
      await Swal.fire({ icon: 'error', title: 'Required fields missing', text: 'Complete the username, password, and all personal details.' });
      return;
    }
    if (users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
      await Swal.fire({ icon: 'error', title: 'Username already exists', text: 'Choose a different username.' });
      return;
    }

    setSaving(true);
    try {
      const passwordHash = await sha256(credentials.password);
      update((d) => d.users.push({
        id: uid(),
        username,
        role: 'user',
        passwordHash,
        personal: { ...personal },
        banks: [],
        identities: [],
      }));
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Unable to add user',
        text: error instanceof Error ? error.message : 'An unexpected error occurred.',
      });
      return;
    } finally {
      setSaving(false);
    }

    await Swal.fire({ icon: 'success', title: 'User added', text: `${username} can now sign in to FinTrack.` });
    onAdded();
  };

  return (
    <form className="card personal-form user-form" onSubmit={addUser}>
      <div className="form-heading">
        <h2>Add user</h2>
        <p>Create login credentials and enter the user's personal details.</p>
      </div>
      <label>
        <span>Username <span className="required-mark" aria-hidden="true">*</span></span>
        <input required value={credentials.username} onChange={(e) => setCredentials({ ...credentials, username: e.target.value })} />
      </label>
      <label>
        <span>Password <span className="required-mark" aria-hidden="true">*</span></span>
        <input required type="password" autoComplete="new-password" value={credentials.password} onChange={(e) => setCredentials({ ...credentials, password: e.target.value })} />
      </label>
      <PersonalFields personal={personal} onChange={(key, value) => setPersonal({ ...personal, [key]: value })} />
      <div className="form-actions">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button className="primary" disabled={saving}>{saving ? 'Adding...' : 'Add user'}</button>
      </div>
    </form>
  );
}

function PersonalUsers({ userId }) {
  const users = useDb().users;
  const { logout } = useAuth();
  const [editingId, setEditingId] = useState(null);
  const [adding, setAdding] = useState(false);
  const currentUser = users.find((user) => user.id === userId);
  const listedUsers = currentUser?.role === 'admin' ? users : currentUser ? [currentUser] : [];
  const canAddUsers = currentUser?.role === 'admin';
  const table = useTableData(listedUsers, ['personal.fullName', 'username', 'role', 'personal.email', 'personal.phone', 'personal.dob', 'personal.address'], 'role');
  const editingUser = listedUsers.find((user) => user.id === editingId);

  const deleteUser = async (user) => {
    if (!canAddUsers) return;
    if (users.length <= 1) {
      await Swal.fire({ icon: 'info', title: 'Cannot delete account', text: 'At least one account must remain in FinTrack.' });
      return;
    }

    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete this account?',
      text: `The account "${user.username}" and its data will be permanently removed.`,
      showCancelButton: true,
      confirmButtonText: 'Delete account',
      confirmButtonColor: '#c92a2a',
      cancelButtonText: 'Cancel',
    });
    if (!result.isConfirmed) return;

    update((d) => {
      d.users = d.users.filter((item) => item.id !== user.id);
      d.expenses = d.expenses.filter((expense) => expense.userId !== user.id);
    });
    if (editingId === user.id) setEditingId(null);
    await Swal.fire({ icon: 'success', title: 'Account deleted', text: `${user.username}'s account has been removed.` });
    if (user.id === userId) logout();
  };

  return (
    <>
      <section className="card user-list-card">
        <div className="user-list-heading">
          <div>
            <h2>Personal details</h2>
            <p>{currentUser?.role === 'admin' ? 'Manage personal and account details for all users.' : 'Manage personal and account details for the signed-in user.'}</p>
          </div>
          <div className="user-list-tools">
            <span className="user-count">{listedUsers.length} {listedUsers.length === 1 ? 'account' : 'accounts'}</span>
            {canAddUsers && <button type="button" className="primary add-user-button" onClick={() => { setEditingId(null); setAdding(true); }}><ActionIcon name="add" />Add user</button>}
          </div>
        </div>
        <TableToolbar table={table} filterLabel="Role" />
        <div className="user-table-wrap">
          <table className="user-list">
            <thead>
              <tr><th>Full name</th><th>Username</th><th>Role</th><th>Email</th><th>Phone</th><th>Date of birth</th><th>Address</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {table.pageRows.map((user) => (
                <tr key={user.id}>
                  <td>{user.personal.fullName || 'Not provided'}</td>
                  <td>{user.username}</td>
                  <td>{user.role === 'admin' ? 'Admin' : user.role === 'customer' ? 'Customer' : 'User'}</td>
                  <td>{user.personal.email || 'Not provided'}</td>
                  <td>{user.personal.phone || 'Not provided'}</td>
                  <td>{user.personal.dob || 'Not provided'}</td>
                  <td className="user-address" title={user.personal.address}>{user.personal.address || 'Not provided'}</td>
                  <td>
                    <div className="user-actions">
                      <button type="button" className="user-edit" aria-label={`Edit ${user.username}`} onClick={() => { setAdding(false); setEditingId(user.id); }}><ActionIcon name="edit" />Edit</button>
                      {canAddUsers && <button type="button" className="user-delete" aria-label={`Delete ${user.username}`} onClick={() => deleteUser(user)}><ActionIcon name="delete" />Delete</button>}
                    </div>
                  </td>
                </tr>
              ))}
              {table.filteredRows.length === 0 && <tr><td colSpan="8" className="empty-users">{listedUsers.length === 0 ? 'No signed-in user details found.' : 'No matching users.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <TablePagination table={table} />
      </section>
      {adding && canAddUsers && <AddUserForm users={users} onCancel={() => setAdding(false)} onAdded={() => { setAdding(false); logout(); }} />}
      {editingUser && <PersonalEditor key={editingUser.id} user={editingUser} onCancel={() => setEditingId(null)} onSaved={() => setEditingId(null)} />}
    </>
  );
}

export default function Profile() {
  const { userId } = useAuth();
  const [tab, setTab] = useState(0);
  return (
    <>
      <h1>User management</h1>
      <div className="tabs">{TABS.map((t, i) => <button key={t} className={i === tab ? 'active' : ''} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 0 && <PersonalUsers userId={userId} />}
      {tab === 1 && <BankEditor userId={userId} />}
      {tab === 2 && <ListEditor
        userId={userId}
        field="identities"
        fields={IDENT}
        title="Identity proof"
        description="Manage your saved identity documents."
        recordLabel="identity proof"
        emptyMessage="No identity proofs added yet."
      />}
    </>
  );
}
