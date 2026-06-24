import React, { useEffect, useState } from 'react';
import { Zap, CheckCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Layout from '../components/layout/Layout';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const PACKAGE_COLORS = {
  small:  { bg: '#1e293b', border: '#3b82f6', label: '#3b82f6' },
  medium: { bg: '#1a2e1a', border: '#10b981', label: '#10b981' },
  large:  { bg: '#2a1f0f', border: '#f59e0b', label: '#f59e0b' },
};

export default function CreditsPage() {
  const { user, updateCredits } = useAuth();
  const [packages, setPackages]   = useState([]);
  const [history, setHistory]     = useState([]);
  const [buying, setBuying]       = useState(null);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/payments/packages'),
      api.get('/credits/history'),
    ]).then(([pkgs, hist]) => {
      setPackages(pkgs.data.packages);
      setHistory(hist.data.transactions);
    }).catch(() => toast.error('Failed to load credits info.'))
      .finally(() => setLoading(false));
  }, []);

  const handleBuy = async (pkg) => {
    if (buying) return;
    setBuying(pkg.id);

    try {
      // 1. Create order on backend
      const orderRes = await api.post('/payments/create-order', { packageId: pkg.id });
      const { orderId, amount, currency, keyId, prefill } = orderRes.data;

      // 2. Open Razorpay checkout
      const options = {
        key: keyId || process.env.REACT_APP_RAZORPAY_KEY_ID,
        amount,
        currency,
        order_id: orderId,
        name: 'Expo Lead Capture',
        description: `${pkg.label} — ${pkg.credits} credits`,
        prefill,
        theme: { color: '#3b82f6' },
        handler: async (response) => {
          try {
            // 3. Verify payment with backend
            const verifyRes = await api.post('/payments/verify', {
              razorpayOrderId:   response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            updateCredits(verifyRes.data.credits);
            toast.success(`🎉 ${pkg.credits} credits added!`);
            // Refresh history
            const hist = await api.get('/credits/history');
            setHistory(hist.data.transactions);
          } catch {
            toast.error('Payment verification failed. Contact support.');
          } finally {
            setBuying(null);
          }
        },
        modal: {
          ondismiss: () => setBuying(null),
        },
      };

      if (!window.Razorpay) {
        toast.error('Payment SDK not loaded. Refresh the page.');
        setBuying(null);
        return;
      }
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not start payment.');
      setBuying(null);
    }
  };

  return (
    <Layout>
      <div className="page">
        <div className="page-header">
          <h2>Credits</h2>
        </div>

        {/* Balance */}
        <div style={{
          background: 'linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%)',
          borderRadius: 18, padding: '28px 24px', marginBottom: 28,
          display: 'flex', alignItems: 'center', gap: 20,
          border: '1px solid #3b82f640',
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'rgba(255,255,255,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={26} color="#fff" />
          </div>
          <div>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem',
              textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>
              Current balance
            </p>
            <p style={{ color: '#fff', fontSize: '2.5rem', fontWeight: 800,
              fontFamily: 'var(--font-display)', lineHeight: 1 }}>
              {user?.credits ?? 0}
              <span style={{ fontSize: '1rem', fontWeight: 400, marginLeft: 8, opacity: 0.7 }}>credits</span>
            </p>
          </div>
        </div>

        {/* Packages */}
        <h3 style={{ marginBottom: 14 }}>Buy credits</h3>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 96, borderRadius: 14 }} />)}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32 }}>
            {packages.map(pkg => {
              const colors = PACKAGE_COLORS[pkg.id] || PACKAGE_COLORS.small;
              const isLoading = buying === pkg.id;
              return (
                <button key={pkg.id} onClick={() => handleBuy(pkg)} disabled={!!buying}
                  style={{
                    background: colors.bg, border: `1.5px solid ${colors.border}`,
                    borderRadius: 14, padding: '18px 20px', cursor: 'pointer', textAlign: 'left',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    opacity: buying && buying !== pkg.id ? 0.5 : 1,
                    transition: 'opacity 0.2s',
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <Zap size={22} color={colors.label} />
                    <div>
                      <p style={{ fontWeight: 700, color: 'var(--clr-text)', fontSize: '1rem' }}>
                        {pkg.credits} credits
                      </p>
                      <p style={{ fontSize: '0.8rem', color: colors.label, marginTop: 2 }}>
                        {pkg.label}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div>
                      <p style={{ fontWeight: 700, color: 'var(--clr-text)', textAlign: 'right' }}>
                        ₹{(pkg.amountPaise / 100).toFixed(0)}
                      </p>
                      <p style={{ fontSize: '0.7rem', color: 'var(--clr-text-3)', textAlign: 'right' }}>
                        ₹{(pkg.amountPaise / 100 / pkg.credits).toFixed(0)}/scan
                      </p>
                    </div>
                    {isLoading
                      ? <span className="spinner" style={{ width: 18, height: 18 }} />
                      : <div style={{ background: colors.border, borderRadius: 8, padding: '6px 14px',
                          fontSize: '0.8rem', fontWeight: 700, color: '#fff' }}>Buy</div>
                    }
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* History */}
        <h3 style={{ marginBottom: 14 }}>Transaction history</h3>

        {history.length === 0 ? (
          <p className="text-muted text-sm">No transactions yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {history.map(tx => (
              <div key={tx.id} className="card" style={{ display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {tx.status === 'SUCCESS'
                    ? <CheckCircle size={18} color="var(--clr-success)" />
                    : <Clock size={18} color="var(--clr-warning)" />}
                  <div>
                    <p style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--clr-text)' }}>
                      +{tx.credits} credits
                    </p>
                    <p style={{ fontSize: '0.7rem', color: 'var(--clr-text-3)', marginTop: 2 }}>
                      {format(new Date(tx.createdAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--clr-text)' }}>
                    ₹{tx.amount}
                  </p>
                  <span className={`badge ${tx.status === 'SUCCESS' ? 'badge-green' : 'badge-yellow'}`}
                    style={{ marginTop: 4 }}>
                    {tx.status.toLowerCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="bottomnav-spacer" />
      </div>
    </Layout>
  );
}
