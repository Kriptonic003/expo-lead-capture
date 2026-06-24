import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Building2, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function CompleteProfile() {
  const [form, setForm]       = useState({ name: '', company: '', designation: '' });
  const [loading, setLoading] = useState(false);
  const { refreshUser }       = useAuth();
  const navigate              = useNavigate();

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.company) return toast.error('Name and company are required.');
    setLoading(true);
    try {
      await api.post('/auth/complete-profile', form);
      await refreshUser();
      toast.success('Profile saved! Your QR code is ready.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save profile.');
    } finally {
      setLoading(false);
    }
  };

  const inputIcon = (icon, field, placeholder, type = 'text') => (
    <div style={{ position: 'relative' }}>
      <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
        color: 'var(--clr-text-3)', display: 'flex' }}>{icon}</span>
      <input
        type={type}
        placeholder={placeholder}
        value={form[field]}
        onChange={set(field)}
        style={{ paddingLeft: 40 }}
      />
    </div>
  );

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: '24px 20px',
    }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'var(--clr-accent-glow)', border: '1.5px solid var(--clr-accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px',
          }}>
            <User size={26} color="var(--clr-accent)" />
          </div>
          <h2>Set up your profile</h2>
          <p className="text-muted text-sm" style={{ marginTop: 6 }}>
            This info will appear on your visitor card when someone scans your QR.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label>Full name *</label>
            {inputIcon(<User size={16} />, 'name', 'Jane Smith')}
          </div>
          <div className="form-group">
            <label>Company *</label>
            {inputIcon(<Building2 size={16} />, 'company', 'Acme Inc.')}
          </div>
          <div className="form-group">
            <label>Designation</label>
            {inputIcon(<Briefcase size={16} />, 'designation', 'Sales Manager')}
          </div>

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
            {loading ? <span className="spinner" /> : 'Save & Generate My QR'}
          </button>
        </form>
      </div>
    </div>
  );
}
