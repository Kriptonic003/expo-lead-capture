import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QrScanner from 'qr-scanner';
import { X, CheckCircle, AlertCircle, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const STATE = { IDLE: 'idle', SCANNING: 'scanning', SUCCESS: 'success', ERROR: 'error' };

export default function ScanPage() {
  const navigate  = useNavigate();
  const { user, updateCredits } = useAuth();
  const videoRef  = useRef(null);
  const scannerRef = useRef(null);

  const [state, setState]     = useState(STATE.SCANNING);
  const [result, setResult]   = useState(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!videoRef.current) return;
    const scanner = new QrScanner(videoRef.current, (result) => handleScan(result.data), {
      highlightScanRegion: true,
      highlightCodeOutline: true,
      preferredCamera: 'environment',
    });
    scannerRef.current = scanner;
    scanner.start().catch(() => toast.error('Camera access denied. Allow camera and try again.'));
    return () => scanner.destroy();
  }, []); // eslint-disable-line

  const handleScan = async (data) => {
    if (scanning) return;
    // Extract profileLink from URL or use raw value
    let profileLink = data;
    try {
      const url = new URL(data);
      profileLink = url.pathname.split('/profile/')[1] || data;
    } catch {}

    if (!profileLink) return;

    scannerRef.current?.stop();
    setScanning(true);

    try {
      const res = await api.post('/leads/scan', { profileLink });
      setResult(res.data);
      updateCredits(res.data.remainingCredits);
      setState(STATE.SUCCESS);
    } catch (err) {
      const msg = err.response?.data?.error || 'Scan failed.';
      setResult({ error: msg });
      setState(STATE.ERROR);
      if (err.response?.status === 403) {
        // No credits
        toast.error('No credits remaining. Please top up.');
      }
    } finally {
      setScanning(false);
    }
  };

  const handleRetry = () => {
    setState(STATE.SCANNING);
    setResult(null);
    scannerRef.current?.start();
  };

  const handleClose = () => navigate(-1);

  if (user?.credits <= 0 && state === STATE.SCANNING) {
    return (
      <div style={{
        minHeight: '100dvh', background: 'var(--clr-bg)',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: 24, textAlign: 'center', gap: 20,
      }}>
        <Zap size={52} color="var(--clr-warning)" />
        <h2>No credits remaining</h2>
        <p className="text-muted">Purchase credits to start scanning visitor QR codes.</p>
        <button className="btn btn-primary" style={{ maxWidth: 280 }} onClick={() => navigate('/credits')}>
          Buy Credits
        </button>
        <button className="btn btn-secondary" style={{ maxWidth: 280 }} onClick={handleClose}>
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', background: '#000', position: 'relative', overflow: 'hidden' }}>
      {/* Camera */}
      <video
        ref={videoRef}
        style={{ width: '100%', height: '100dvh', objectFit: 'cover', display: 'block' }}
      />

      {/* Overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 35%, transparent 65%, rgba(0,0,0,0.8) 100%)',
        display: 'flex', flexDirection: 'column',
      }}>
        {/* Top bar */}
        <div style={{ padding: '20px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{
            background: 'rgba(59,130,246,0.2)', border: '1px solid var(--clr-accent)',
            borderRadius: 100, padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 6,
            color: 'var(--clr-accent)', fontSize: '0.875rem', fontWeight: 700,
          }}>
            <Zap size={13} /> {user?.credits} credits
          </div>
          <button onClick={handleClose} style={{
            background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: '50%', width: 40, height: 40, display: 'flex', alignItems: 'center',
            justifyContent: 'center', cursor: 'pointer', color: '#fff',
          }}>
            <X size={20} />
          </button>
        </div>

        {/* Label */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {scanning && (
            <div style={{ background: 'rgba(0,0,0,0.6)', borderRadius: 12, padding: '12px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}>
                <span className="spinner" /> Processing…
              </div>
            </div>
          )}
        </div>

        {/* Bottom hint */}
        <div style={{ padding: 32, textAlign: 'center' }}>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem' }}>
            Point at a visitor's QR code
          </p>
        </div>
      </div>

      {/* Result overlay */}
      {(state === STATE.SUCCESS || state === STATE.ERROR) && (
        <div style={{
          position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', padding: 24, gap: 20,
        }}>
          {state === STATE.SUCCESS ? (
            <>
              <CheckCircle size={60} color="var(--clr-success)" />
              <h2 style={{ color: '#fff', textAlign: 'center' }}>Lead captured!</h2>
              <div className="card" style={{ width: '100%', maxWidth: 340 }}>
                <p className="fw-600" style={{ color: 'var(--clr-text)', fontSize: '1.1rem' }}>
                  {result?.lead?.visitorName}
                </p>
                <p className="text-muted text-sm" style={{ marginTop: 4 }}>{result?.lead?.visitorCompany}</p>
                <p className="text-muted text-sm">{result?.lead?.visitorEmail}</p>
                <p style={{ marginTop: 12, fontSize: '0.75rem', color: 'var(--clr-text-3)' }}>
                  Credits remaining: <strong style={{ color: 'var(--clr-accent)' }}>{result?.remainingCredits}</strong>
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, width: '100%', maxWidth: 340 }}>
                <button className="btn btn-secondary" onClick={() => navigate(`/leads/${result?.lead?.id}`)}>
                  Add Note
                </button>
                <button className="btn btn-primary" onClick={handleRetry}>
                  Scan Next
                </button>
              </div>
            </>
          ) : (
            <>
              <AlertCircle size={60} color="var(--clr-danger)" />
              <h2 style={{ color: '#fff', textAlign: 'center' }}>Scan failed</h2>
              <p style={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>{result?.error}</p>
              <div style={{ display: 'flex', gap: 10, width: '100%', maxWidth: 340 }}>
                <button className="btn btn-secondary" onClick={handleClose}>Cancel</button>
                <button className="btn btn-primary" onClick={handleRetry}>Try Again</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
