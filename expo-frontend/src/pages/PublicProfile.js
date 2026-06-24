import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Mail, Building2, Briefcase, Zap } from 'lucide-react';
import api from '../utils/api';

export default function PublicProfile() {
  const { profileLink }   = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api.get(`/profile/public/${profileLink}`)
      .then(res => setProfile(res.data.profile))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [profileLink]);

  const initials = profile?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  if (loading) return (
    <div style={{ minHeight: '100dvh', background: 'var(--clr-bg)', display: 'flex',
      alignItems: 'center', justifyContent: 'center' }}>
      <span className="spinner" style={{ width: 36, height: 36 }} />
    </div>
  );

  if (notFound) return (
    <div style={{ minHeight: '100dvh', background: 'var(--clr-bg)', display: 'flex',
      flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: 24, textAlign: 'center', gap: 16 }}>
      <p style={{ fontSize: '3rem' }}>🔍</p>
      <h2>Profile not found</h2>
      <p className="text-muted text-sm">This QR code may be invalid or expired.</p>
    </div>
  );

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--clr-bg)', display: 'flex',
      flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '24px 20px', }}>

      {/* Card */}
      <div style={{
        width: '100%', maxWidth: 380,
        background: 'var(--clr-surface)', border: '1px solid var(--clr-border)',
        borderRadius: 24, overflow: 'hidden',
        boxShadow: '0 0 60px rgba(59,130,246,0.1)',
      }}>
        {/* Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%)',
          height: 80, position: 'relative',
        }}>
          <div style={{
            position: 'absolute', bottom: -32, left: 24,
            width: 64, height: 64, borderRadius: '50%',
            background: 'var(--clr-accent)', border: '3px solid var(--clr-surface)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.25rem', fontWeight: 800, color: '#fff',
            fontFamily: 'var(--font-display)',
          }}>{initials}</div>
        </div>

        <div style={{ padding: '44px 24px 28px' }}>
          <h2 style={{ marginBottom: 4 }}>{profile.name}</h2>
          {profile.designation && (
            <p style={{ color: 'var(--clr-accent)', fontWeight: 600, fontSize: '0.875rem', marginBottom: 4 }}>
              {profile.designation}
            </p>
          )}
          {profile.company && (
            <p className="text-muted text-sm" style={{ marginBottom: 20 }}>{profile.company}</p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <ContactRow icon={<Mail size={15} />} value={profile.email} />
            {profile.company && <ContactRow icon={<Building2 size={15} />} value={profile.company} />}
            {profile.designation && <ContactRow icon={<Briefcase size={15} />} value={profile.designation} />}
          </div>
        </div>
      </div>

      {/* Powered by */}
      <div style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 6,
        color: 'var(--clr-text-3)', fontSize: '0.75rem' }}>
        <Zap size={13} color="var(--clr-accent)" />
        Powered by ExpoLead · Tomatrix
      </div>
    </div>
  );
}

function ContactRow({ icon, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10,
      color: 'var(--clr-text-2)', fontSize: '0.875rem' }}>
      <span style={{ color: 'var(--clr-text-3)', flexShrink: 0 }}>{icon}</span>
      {value}
    </div>
  );
}
