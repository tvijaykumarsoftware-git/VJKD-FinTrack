import { createContext, useContext, useState } from 'react';
import { getDbSnapshot } from './authDb';
import { sha256 } from './store';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [userId, setUserId] = useState(sessionStorage.getItem('fintrack_uid'));

  async function login(username, password) {
    const hash = await sha256(password);
    const u = getDbSnapshot().users.find((x) => x.username === username && x.passwordHash === hash);
    if (!u) return false;
    sessionStorage.setItem('fintrack_uid', u.id);
    setUserId(u.id);
    return true;
  }
  function logout() { sessionStorage.removeItem('fintrack_uid'); setUserId(null); }

  return <Ctx.Provider value={{ userId, login, logout }}>{children}</Ctx.Provider>;
}
