import { createContext, useContext, useState } from 'react';
import { setToken } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('btsUser');
    if (saved) {
      const parsed = JSON.parse(saved);
      setToken(parsed.token);
      return parsed;
    }
    return null;
  });

  const signIn = (data) => {
    // expected shape from backend: { token, user: { id, name, email, role } }
    const session = { token: data.token, ...data.user };
    setToken(data.token);
    sessionStorage.setItem('btsUser', JSON.stringify(session));
    setUser(session);
  };

  const signOut = () => {
    setToken(null);
    sessionStorage.removeItem('btsUser');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
