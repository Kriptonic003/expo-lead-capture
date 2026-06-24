import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Building2, Briefcase, FileText, Trash2, Save } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../utils/api';

export default function LeadDetail() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const [lead, setLead]       = useState(null);
  const [notes, setNotes]     = useState('');
  const [saving, setSaving]   = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/leads/${id}`)
      .then(res => { setLead(res.data.lead); setNotes(res.data.lead.notes || ''); })
      .catch(() => { toast.error('Lead not found.'); navigate('/leads'); })
      .finally(() => setLoading(false));
  }, [id]); // eslint-disable-line

  const handleSaveNotes = async () => {
    setSaving(true);
    try {
      const res = await api.patch(`/leads/${id}/notes`, { notes });
      setLead(res.data.lead);
      toast.success('Notes saved.');
    } catch {
      toast.error('Failed to save notes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this lead? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await api.delete(`/leads/${id}`);
      toast.success('Lead deleted.');
      navigate('/leads');
    } catch {
      toast.error('Failed to delete.');
      setDeleting(false);
    }
  };

  if (loading) return (
    <div style={{ minHeight: '100dvh', background: 'var(--clr-bg)', padding: 24 }}>
      <div className="skeleton" style={{ height: 20, width: 80, borderRadius: 8, marginBottom: 24 }} />
      <div className="skeleton" style={{ height: 160, borderRadius: 16 }} />
    </div>
  );

  if (!lead) return null;

  const initials = lead.visitorName?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--clr-bg)', padding: '0 0 40px' }}>
      {/* Header */}
      <div style={{
        background: 'var(--clr-surface)', borderBottom: '1px solid var(--clr-border)',
        padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14,
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <button onClick={() => navigate('/leads')} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--clr-text-2)', display: 'flex', padding: 4,
        }}>
          <ArrowLeft size={22} />
        </button>
        <h3 style={{ margin: 0 }}>Lead detail</h3>
      </div>

      <div style={{ padding: '24px 20px', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Avatar + name card */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
            background: 'var(--clr-accent-glow)', border: '2px solid var(--clr-accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.25rem', fontWeight: 700, color: 'var(--clr-accent)',
          }}>{initials}</div>
          <div>
            <p style={{ fontWeight: 700, color: 'var(--clr-text)', fontSize: '1.1rem' }}>
              {lead.visitorName}
            </p>
            <p className="text-muted text-sm" style={{ marginTop: 2 }}>
              Scanned {format(new Date(lead.scannedAt), "MMM d, yyyy 'at' h:mm a")}
            </p>
          </div>
        </div>

        {/* Contact info */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h4 style={{ color: 'var(--clr-text-2)', textTransform: 'uppercase',
            fontSize: '0.75rem', letterSpacing: '0.06em', marginBottom: 2 }}>
            Contact Info
          </h4>
          <InfoRow icon={<Mail size={16} />} label="Email" value={lead.visitorEmail} />
          {lead.visitorCompany && <InfoRow icon={<Building2 size={16} />} label="Company" value={lead.visitorCompany} />}
          {lead.visitorDesignation && <InfoRow icon={<Briefcase size={16} />} label="Role" value={lead.visitorDesignation} />}
        </div>

        {/* Notes */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={16} color="var(--clr-accent)" />
            <h4>Notes</h4>
          </div>
          <textarea
            placeholder="e.g. Interested in pricing, follow up next week…"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={4}
          />
          <button className="btn btn-primary" onClick={handleSaveNotes} disabled={saving}>
            {saving ? <span className="spinner" /> : <><Save size={15} /> Save notes</>}
          </button>
        </div>

        {/* Delete */}
        <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? <span className="spinner" /> : <><Trash2 size={15} /> Delete lead</>}
        </button>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <span style={{ color: 'var(--clr-text-3)', marginTop: 2 }}>{icon}</span>
      <div>
        <div style={{ fontSize: '0.7rem', color: 'var(--clr-text-3)', textTransform: 'uppercase',
          letterSpacing: '0.05em', marginBottom: 2 }}>{label}</div>
        <div style={{ color: 'var(--clr-text)', fontSize: '0.9rem' }}>{value}</div>
      </div>
    </div>
  );
}
