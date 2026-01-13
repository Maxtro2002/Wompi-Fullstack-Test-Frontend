import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { api } from '../api/client.js';
import { setCustomer } from '../store/checkoutSlice.js';

export default function LoginWidget({ mode = 'inline' }) {
  const dispatch = useDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.login({ email, password });
      // Backend returns { customerId }
      if (res && res.customerId) {
        dispatch(
          setCustomer({
            id: res.customerId,
            name: res.name || '',
            email: email,
            token: res.token || res.authToken || null,
          }),
        );
      } else {
        setError('Invalid login response');
      }
    } catch (e) {
      console.error('Login failed', e);
      setError(e?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const isCard = mode === 'card';

  if (isCard) {
    return (
      <div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <label style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
            Email
            <input
              className="field-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ marginTop: '0.2rem', width: '100%' }}
            />
          </label>
          <label style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
            Password
            <input
              className="field-input"
              placeholder="••••••••"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ marginTop: '0.2rem', width: '100%' }}
            />
          </label>
          <button
            className="button-primary"
            type="button"
            onClick={handleLogin}
            disabled={loading}
            style={{ marginTop: '0.25rem', width: '100%' }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </div>
        {error && <p style={{ color: '#fca5a5', fontSize: '0.8rem', marginTop: '0.5rem' }}>{error}</p>}
      </div>
    );
  }

  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>{/* inline small login */}
        <input
          className="field-input"
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ flex: 1 }}
        />
        <input
          className="field-input"
          placeholder="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ flex: 1 }}
        />
        <button className="button-primary" type="button" onClick={handleLogin} disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </div>
      {error && <p style={{ color: '#fca5a5', fontSize: '0.8rem', marginTop: '0.35rem' }}>{error}</p>}
    </div>
  );
}
