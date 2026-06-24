import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Download, Users, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import api from '../utils/api';

export default function LeadsPage() {
  const navigate = useNavigate();
  const [leads, setLeads]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [page, setPage]       = useState(1);
  const [pagination, setPagination] = useState(null);
  const [exporting, setExporting]   = useState(false);

  const fetchLeads = useCallback(async (q = '', p = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/leads', { params: { search: q, page: p, limit: 20 } });
      setLeads(res.data.leads);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => { fetchLeads(search, 1); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line

  const handleExport = async () => {
    setExporting(true);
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
      toast.error('No leads to export.');
    } finally {
      setExporting(false);
    }
  };

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  return (
    <Layout>
      <div className="page">
        <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2>Leads</h2>
          <button className="btn btn-secondary btn-sm" onClick={handleExport} disabled={exporting}>
            {exporting ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <Download size={15} />}
            Export
          </button>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: 20 }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%',
            transform: 'translateY(-50%)', color: 'var(--clr-text-3)' }} />
          <input
            type="text"
            placeholder="Search name, email, company…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 40 }}
          />
        </div>

        {/* Total */}
        {pagination && (
          <p className="text-muted text-xs" style={{ marginBottom: 12 }}>
            {pagination.total} lead{pagination.total !== 1 ? 's' : ''} total
          </p>
        )}

        {/* List */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 76, borderRadius: 12 }} />)}
          </div>
        ) : leads.length === 0 ? (
          <div className="empty-state">
            <Users size={48} />
            <h3>{search ? 'No results' : 'No leads yet'}</h3>
            <p className="text-sm">{search ? 'Try a different search term.' : 'Scan a visitor QR to get started.'}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {leads.map(lead => (
              <button key={lead.id} onClick={() => navigate(`/leads/${lead.id}`)} style={{
                background: 'var(--clr-surface)', border: '1px solid var(--clr-border)',
                borderRadius: 12, padding: '14px 16px', cursor: 'pointer', textAlign: 'left',
                display: 'flex', alignItems: 'center', gap: 14, width: '100%',
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
                  background: 'var(--clr-accent-glow)', border: '1px solid var(--clr-accent)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.875rem', fontWeight: 700, color: 'var(--clr-accent)',
                }}>{initials(lead.visitorName)}</div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: 'var(--clr-text)', overflow: 'hidden',
                    textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.visitorName}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-2)', marginTop: 2 }}>
                    {lead.visitorCompany || lead.visitorEmail}
                  </div>
                  {lead.notes && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--clr-accent)', marginTop: 3,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      📝 {lead.notes}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--clr-text-3)' }}>
                    {format(new Date(lead.scannedAt), 'MMM d')}
                  </div>
                  <ChevronRight size={14} color="var(--clr-text-3)" />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 }}>
            <button className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => { setPage(p => p-1); fetchLeads(search, page-1); }}>
              Prev
            </button>
            <span style={{ padding: '8px 12px', color: 'var(--clr-text-2)', fontSize: '0.875rem' }}>
              {page} / {pagination.pages}
            </span>
            <button className="btn btn-secondary btn-sm"
              disabled={page >= pagination.pages}
              onClick={() => { setPage(p => p+1); fetchLeads(search, page+1); }}>
              Next
            </button>
          </div>
        )}

        <div className="bottomnav-spacer" />
      </div>
    </Layout>
  );
}
