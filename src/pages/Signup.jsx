import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { PersonalFields, createEmptyPersonal, PERSONAL } from '../personalFields';
import { sha256, uid, update, useDb } from '../store';

export default function Signup() {
  const users = useDb().users;
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [role, setRole] = useState('user');
  const [personal, setPersonal] = useState(createEmptyPersonal);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const username = credentials.username.trim();
    if (!username || !credentials.password.trim() || PERSONAL.some(([key]) => !personal[key]?.trim())) {
      await Swal.fire({ icon: 'error', title: 'Required fields missing', text: 'Complete your username, password, and all personal details.' });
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
        role: role === 'customer' ? 'customer' : 'user',
        passwordHash,
        personal: { ...personal },
        banks: [],
        identities: [],
      }));
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Unable to create account',
        text: error instanceof Error ? error.message : 'An unexpected error occurred.',
      });
      return;
    } finally {
      setSaving(false);
    }

    await Swal.fire({ icon: 'success', title: 'Account created', text: 'You can now sign in with your new username and password.' });
    navigate('/login', { replace: true, state: { username } });
  };

  return (
    <form className="card personal-form signup-form" onSubmit={submit}>
      <div className="form-heading">
        <h2 className="signup-brand"><img src="/fintrack-logo.png" alt="VJKD Expense Tracker" /></h2>
        <p>Enter your login credentials and personal details.</p>
      </div>
      <label>
        <span>Username <span className="required-mark" aria-hidden="true">*</span></span>
        <input required autoComplete="username" value={credentials.username} onChange={(e) => setCredentials({ ...credentials, username: e.target.value })} />
      </label>
      <label>
        <span>Password <span className="required-mark" aria-hidden="true">*</span></span>
        <input required type="password" autoComplete="new-password" value={credentials.password} onChange={(e) => setCredentials({ ...credentials, password: e.target.value })} />
      </label>
      <label>
        <span>Role</span>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="admin" disabled>Admin (assigned by an administrator)</option>
          <option value="user">User</option>
          <option value="customer">Customer</option>
        </select>
      </label>
      <PersonalFields personal={personal} onChange={(key, value) => setPersonal({ ...personal, [key]: value })} />
      <div className="form-actions">
        <button className="primary" disabled={saving}>{saving ? 'Creating account...' : 'Sign up'}</button>
      </div>
      <p className="signup-footer">Already have an account? <Link to="/login">Log in</Link></p>
    </form>
  );
}
