import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

export default function LoginPage() {
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error('Enter your email address.');
    setLoading(true);
    try {
      await api.post('/auth/send-otp', { email });
      toast.success('OTP sent! Check your email.');
      navigate('/otp', { state: { email } });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 20px',
      background: 'var(--clr-bg)',
    }}>
      {/* Logo */}
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{
          width: 64, height: 64,
          background: 'var(--clr-accent-glow)',
          border: '1.5px solid var(--clr-accent)',
          borderRadius: 18,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px',
        }}>
          <Zap size={30} color="var(--clr-accent)" />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem' }}>
          Expo<span style={{ color: 'var(--clr-accent)' }}>Lead</span>
        </h1>
        <p className="text-muted" style={{ marginTop: 6, fontSize: '0.9rem' }}>
          Capture leads in under 10 seconds
        </p>
      </div>

      {/* Card */}
      <div className="card" style={{ width: '100%', maxWidth: 400 }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: 6 }}>Sign in</h2>
        <p className="text-muted text-sm" style={{ marginBottom: 24 }}>
          We'll send a one-time code to your email.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{
                position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                color: 'var(--clr-text-3)',
              }} />
              <input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: 40 }}
                autoComplete="email"
                autoFocus
              />
            </div>
          </div>

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Send OTP'}
          </button>
        </form>
      </div>

      <p className="text-muted text-xs" style={{ marginTop: 32, textAlign: 'center' }}>
        Powered by Tomatrix · Task 14
      </p>
    </div>
  );
}
