import React, { useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const doLogin = () => {
    const email = emailRef.current?.value || '';
    const password = passwordRef.current?.value || '';
    if (!email || !password || loading) return;
    setLoading(true);
    setError('');
    login(email, password)
      .then(() => { setLoading(false); })
      .catch((err) => { setError(err.message || 'Login failed'); setLoading(false); });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    doLogin();
    return false;
  };

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    doLogin();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      doLogin();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#0a0e1a' }}>
      <div style={{ background: 'rgba(17,24,39,0.7)', backdropFilter: 'blur(16px)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', background: 'linear-gradient(to right, #60a5fa, #22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>CareAI</h1>
          <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '8px' }}>AI Automation Platform</p>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '12px', color: '#f87171', fontSize: '14px', marginBottom: '16px' }}>{error}</div>}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '14px', color: '#9ca3af', marginBottom: '6px' }}>Email</label>
            <input ref={emailRef} type="email" defaultValue="" placeholder="admin@careai.com" onKeyDown={handleKeyDown}
              style={{ width: '100%', background: '#111827', border: '1px solid #374151', borderRadius: '8px', padding: '10px 16px', color: 'white', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '14px', color: '#9ca3af', marginBottom: '6px' }}>Password</label>
            <input ref={passwordRef} type="password" defaultValue="" onKeyDown={handleKeyDown}
              style={{ width: '100%', background: '#111827', border: '1px solid #374151', borderRadius: '8px', padding: '10px 16px', color: 'white', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <button type="submit" onClick={handleClick} disabled={loading}
            style={{ width: '100%', background: 'linear-gradient(to right, #3b82f6, #06b6d4)', color: 'white', borderRadius: '8px', padding: '10px', fontSize: '14px', fontWeight: '500', border: 'none', cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.5 : 1 }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
