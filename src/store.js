import { useSyncExternalStore } from 'react';

// ---- JSON document store: the whole app state is ONE JSON document in localStorage ----
const KEY = 'fintrack_db';
let db = null;
const subs = new Set();

export const uid = () => crypto.randomUUID();

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const normalizeUsers = (users) => users.map((user) => {
  const role = typeof user.role === 'string' ? user.role.trim().toLowerCase() : '';
  const isAdmin = role ? role === 'admin' : (user.username || '').toLowerCase() === 'admin';
  return { ...user, role: isAdmin ? 'admin' : role === 'customer' ? 'customer' : 'user' };
});

async function seed() {
  return {
    users: [{
      id: 'u1', username: 'admin', role: 'admin', passwordHash: await sha256('admin123'),
      personal: { fullName: 'Admin User', email: '', phone: '', dob: '', address: '' },
      banks: [], identities: [],
    }],
    expenses: [],
  };
}

const persist = () => localStorage.setItem(KEY, JSON.stringify(db));
const notify = () => subs.forEach((s) => s());

export async function initDb() {
  const raw = localStorage.getItem(KEY);
  db = raw ? JSON.parse(raw) : await seed();
  db.users = normalizeUsers(db.users);
  persist();
}

// Immutable update: clone -> mutate clone -> persist -> notify React
export function update(fn) {
  db = structuredClone(db);
  fn(db);
  persist();
  notify();
}

export const useDb = () =>
  useSyncExternalStore((cb) => (subs.add(cb), () => subs.delete(cb)), () => db);

export function exportJson(userId) {
  const currentUser = db?.users.find((user) => user.id === userId);
  if (!currentUser) throw new Error('Unable to export data: signed-in user was not found.');

  const exportData = currentUser.role === 'admin'
    ? db
    : {
      ...db,
      users: [currentUser],
      expenses: db.expenses.filter((expense) => expense.userId === currentUser.id),
    };
  const filename = currentUser.role === 'admin'
    ? 'fintrack-data.json'
    : `fintrack-${currentUser.username.replace(/[^a-z0-9_-]/gi, '_')}-data.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: filename }).click();
  URL.revokeObjectURL(url);
}

export function importJson(text) {
  const data = JSON.parse(text);
  if (!Array.isArray(data.users) || !Array.isArray(data.expenses)) throw new Error('Invalid file');
  db = { ...data, users: normalizeUsers(data.users) }; persist(); notify();
}

export const money = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n || 0);

export const CATEGORIES = {
  personal: { label: 'Personal', subs: ['Food', 'Shopping', 'Health', 'Entertainment', 'Other'] },
  travel: { label: 'Travel', subs: ['Flight', 'Train/Bus', 'Hotel', 'Local transport', 'Food'] },
  house: { label: 'House', subs: ['Rent', 'Utilities', 'Maintenance', 'Furniture'] },
  bank: { label: 'Bank', subs: ['Loan', 'Credit Card'] },
  property: { label: 'Property/Land', subs: ['Purchase', 'Registration', 'Tax', 'Maintenance'] },
  other: { label: 'Other', subs: ['Misc'] },
};

export const __get = () => db;
