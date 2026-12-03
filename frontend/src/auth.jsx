import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken()); // true while we check a saved token

  const clear = () => { setToken(null); setUser(null); };

  useEffect(() => {
    setUnauthorizedHandler(clear);
    if (!getToken()){setLoading(false); return;}
    api.me().then(d => setUser(d.user)).catch(clear).finally(() => setLoading(false));
  }, []);

  const accept = d => { setToken(d.token); setUser(d.user); };
  const signin = async (email, password) => accept(await api.signin(email, password));
  const signup = async data => accept(await api.signup(data));

  return (
    <AuthContext.Provider value={{ user, loading, signin, signup, signout: clear }}>
      {children}
    </AuthContext.Provider>
  );
}
