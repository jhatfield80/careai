import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();
const API = '/api';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken && !token) {
      setToken(savedToken);
    }
    
    if (token) {
      fetch(`${API}/auth/me`, { 
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      })
        .then(r => {
          if (r.ok) return r.json();
          throw new Error('Auth failed');
        })
        .then(userData => {
          setUser(userData);
          console.log('User authenticated:', userData);
        })
        .catch((err) => { 
          console.log('Auth check failed:', err);
          localStorage.removeItem('token'); 
          setToken(null); 
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (email, password) => {
    const r = await fetch(`${API}/auth/login`, {
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    if (!r.ok) throw new Error((await r.json()).error);
    const data = await r.json();
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    console.log('Login successful:', data.user);
  };

  const logout = () => { localStorage.removeItem('token'); setToken(null); setUser(null); };

  const apiFetch = (url, opts = {}) => fetch(`${API}${url}`, {
    ...opts, 
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...opts.headers }
  }).then(r => {
    if (!r.ok) {
      throw new Error(`API Error: ${r.status} ${r.statusText}`);
    }
    return r.json();
  });

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, apiFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
