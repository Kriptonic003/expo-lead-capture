import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function OTPPage() {
  const [digits, setDigits]   = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const refs = useRef([]);
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login } = useAuth();
  const email = location.state?.email;

  useEffect(() => {
    if (!email) navigate('/login');
    refs.current[0]?.focus();
  }, []); // eslint-disable-line

  // Countdown for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleChange = (idx, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...digits];
    next[idx] = val;
    setDigits(next);
    if (val && idx < 5) refs.current[idx + 1]?.focus();
    if (next.every(d => d) && next.join('').length === 6) {
      submitOTP(next.join(''));
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      const next = pasted.split('');
      setDigits(next);
      refs.current[5]?.focus();
      submitOTP(pasted);
    }
  };

  const submitOTP = async (otp) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email, otp });
      login(res.data.token, res.data.user);
      toast.success('Welcome!');
      if (!res.data.user.name) {
        navigate('/complete-profile');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid OTP. Try again.');
      setDigits(['', '', '', '', '', '']);
      refs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await api.post('/auth/send-otp', { email });
      toast.success('New OTP sent!');
      setCountdown(60);
      setDigits(['', '', '', '', '', '']);
      refs.current[0]?.focus();
    } catch (err) {
      toast.error('Failed to resend. Try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: '24px 20px',
    }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <button
          onClick={() => navigate('/login')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--clr-text-2)',
            display: 'flex', alignItems: 'center', gap: 6, marginBottom: 32, padding: 0 }}
        >
          <ArrowLeft size={18} /> Back
        </button>

        <h2 style={{ marginBottom: 8 }}>Enter your code</h2>
        <p className="text-muted text-sm" style={{ marginBottom: 32 }}>
          Sent to <strong style={{ color: 'var(--clr-text)' }}>{email}</strong>
        </p>

        {/* OTP boxes */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 32 }}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={el => refs.current[i] = el}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={d}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              onPaste={i === 0 ? handlePaste : undefined}
              style={{
                width: 48, height: 56, textAlign: 'center', fontSize: '1.5rem',
                fontFamily: 'var(--font-display)', fontWeight: 700,
                padding: 0, borderRadius: 'var(--radius-md)',
                border: `2px solid ${d ? 'var(--clr-accent)' : 'var(--clr-border)'}`,
              }}
            />
          ))}
        </div>

        <button
          className="btn btn-primary"
          onClick={() => submitOTP(digits.join(''))}
          disabled={loading || digits.some(d => !d)}
        >
          {loading ? <span className="spinner" /> : 'Verify'}
        </button>

        <div style={{ textAlign: 'center', marginTop: 24 }}>
          {countdown > 0 ? (
            <p className="text-muted text-sm">Resend in {countdown}s</p>
          ) : (
            <button
              onClick={handleResend}
              disabled={resending}
              style={{ background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--clr-accent)', fontSize: '0.9rem', fontWeight: 600 }}
            >
              {resending ? 'Sending…' : 'Resend OTP'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
