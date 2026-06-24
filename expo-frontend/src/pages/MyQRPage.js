import React, { useEffect, useState } from 'react';
import { Share2, Download, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function MyQRPage() {
  const { user }  = useAuth();
  const [qrUrl, setQrUrl]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/profile/qr')
      .then(res => setQrUrl(res.data.qrCodeUrl))
      .catch(() => toast.error('Could not load QR code.'))
      .finally(() => setLoading(false));
  }, []);

  const handleShare = async () => {
    const url = `${window.location.origin}/profile/${user?.profileLink}`;
    if (navigator.share) {
      await navigator.share({ title: `${user?.name}'s Expo Profile`, url });
    } else {
      await navigator.clipboard.writeText(url);
      toast.success('Profile link copied!');
    }
  };

  const handleDownload = () => {
    if (!qrUrl) return;
    const a  = document.createElement('a');
    a.href   = qrUrl;
    a.download = `my-expo-qr-${user?.name?.replace(/\s/g, '-')}.png`;
    a.click();
    toast.success('QR code downloaded!');
  };

  return (
    <Layout>
      <div className="page">
        <div className="page-header">
          <h2>My QR Code</h2>
          <p className="text-muted text-sm" style={{ marginTop: 4 }}>
            Let exhibitors scan this to capture your details as a lead.
          </p>
        </div>

        {/* QR Display */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, marginBottom: 28 }}>
          <div style={{
            background: '#fff', borderRadius: 20, padding: 20,
            boxShadow: '0 0 40px rgba(59,130,246,0.2)',
          }}>
            {loading ? (
              <div className="skeleton" style={{ width: 260, height: 260, borderRadius: 8 }} />
            ) : qrUrl ? (
              <img src={qrUrl} alt="My QR Code" style={{ width: 260, height: 260, display: 'block' }} />
            ) : (
              <div style={{ width: 260, height: 260, display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: '#666', fontSize: '0.875rem', textAlign: 'center' }}>
                QR code not available
              </div>
            )}
          </div>

          {/* User info beneath QR */}
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--clr-text)' }}>{user?.name}</p>
            <p className="text-muted text-sm">{user?.designation} {user?.company && `· ${user?.company}`}</p>
            <p className="text-muted text-xs" style={{ marginTop: 4 }}>{user?.email}</p>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn btn-primary" onClick={handleShare} disabled={!qrUrl}>
            <Share2 size={17} /> Share my profile link
          </button>
          <button className="btn btn-secondary" onClick={handleDownload} disabled={!qrUrl}>
            <Download size={17} /> Download QR image
          </button>
        </div>

        {/* Tip */}
        <div style={{
          background: 'var(--clr-accent-glow)', border: '1px solid var(--clr-accent)',
          borderRadius: 12, padding: '14px 16px', marginTop: 24,
        }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--clr-accent)', lineHeight: 1.6 }}>
            💡 <strong>Tip:</strong> Display this on your phone or print it on a badge so exhibitors can scan you in under 10 seconds.
          </p>
        </div>

        <div className="bottomnav-spacer" />
      </div>
    </Layout>
  );
}
