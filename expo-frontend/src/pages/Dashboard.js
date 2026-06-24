import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, Users, Zap, TrendingUp, ChevronRight, Download } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const [leads, setLeads]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/leads?limit=5')
      .then(res => setLeads(res.data.leads))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async () => {
    try {
      const res = await api.get('/leads/export/csv', { responseType: 'blob' });
      const url  = URL.createObjectURL(res.data);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `leads-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV downloaded!');
    } catch {
      toast.error('No leads to export yet.');
    }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <Layout>
      <div className="page">
        <div className="page-header">
          <p className="text-muted text-sm">{greeting},</p>
          <h2 style={{ marginTop: 2 }}>{user?.name}</h2>
          <p className="text-muted text-xs" style={{ marginTop: 2 }}>{user?.company}</p>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          <StatCard icon={<Users size={20} color="var(--clr-accent)" />} label="Leads" value={leads.length || '—'} />
          <StatCard icon={<Zap size={20} color="var(--clr-warning)" />} label="Credits" value={user?.credits ?? 0} />
        </div>

        {/* Quick actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
          <button className="btn btn-primary" onClick={() => navigate('/scan')}>
            <QrCode size={18} /> Scan a Visitor QR
          </button>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => navigate('/my-qr')}>
              <QrCode size={16} /> My QR
            </button>
            <button className="btn btn-secondary" onClick={handleExport}>
              <Download size={16} /> Export CSV
            </button>
          </div>
          {user?.credits === 0 && (
            <button className="btn btn-secondary" onClick={() => navigate('/credits')}
              style={{ borderColor: 'var(--clr-warning)', color: 'var(--clr-warning)' }}>
              <Zap size={16} /> Buy Credits to Scan
            </button>
          )}
        </div>

        {/* Recent leads */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h3>Recent leads</h3>
          <button onClick={() => navigate('/leads')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--clr-accent)',
              fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 2 }}>
            View all <ChevronRight size={14} />
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 72, borderRadius: 12 }} />)}
          </div>
        ) : leads.length === 0 ? (
          <div className="empty-state">
            <TrendingUp size={48} />
            <h3>No leads yet</h3>
            <p className="text-sm">Scan a visitor's QR code to capture your first lead.</p>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/scan')}>
              Start Scanning
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {leads.map(lead => (
              <LeadCard key={lead.id} lead={lead} onClick={() => navigate(`/leads/${lead.id}`)} />
            ))}
          </div>
        )}

        <div className="bottomnav-spacer" />
      </div>
    </Layout>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {icon}
      <div style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--font-display)',
        color: 'var(--clr-text)' }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-2)', fontWeight: 600,
        textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
    </div>
  );
}

function LeadCard({ lead, onClick }) {
  const initials = lead.visitorName?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <button onClick={onClick} style={{
      background: 'var(--clr-surface)', border: '1px solid var(--clr-border)',
      borderRadius: 12, padding: '14px 16px', cursor: 'pointer', textAlign: 'left',
      display: 'flex', alignItems: 'center', gap: 14, width: '100%',
      transition: 'border-color 0.2s',
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: '50%',
        background: 'var(--clr-accent-glow)', border: '1px solid var(--clr-accent)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.875rem', fontWeight: 700, color: 'var(--clr-accent)', flexShrink: 0,
      }}>{initials}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, color: 'var(--clr-text)', fontSize: '0.9rem',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {lead.visitorName}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-2)', marginTop: 2 }}>
          {lead.visitorCompany || lead.visitorEmail}
        </div>
      </div>
      <div style={{ fontSize: '0.7rem', color: 'var(--clr-text-3)', flexShrink: 0 }}>
        {format(new Date(lead.scannedAt), 'MMM d')}
      </div>
    </button>
  );
}
