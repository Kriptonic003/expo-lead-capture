import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutGrid, Users, QrCode, Zap, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Layout({ children, title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out.');
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      {/* Top Nav */}
      <header className="topnav">
        <div className="topnav-logo">
          <Zap size={20} style={{ color: 'var(--clr-accent)' }} />
          <span>Expo</span>Lead
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="credits-pill">
            <Zap size={13} />
            {user?.credits ?? 0}
          </div>
          <button
            onClick={handleLogout}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--clr-text-3)', padding: 4 }}
            title="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Page content */}
      <main style={{ flex: 1 }}>
        {children}
      </main>

      {/* Bottom Nav */}
      <nav className="bottomnav">
        <NavLink to="/dashboard" className={({ isActive }) => `bottomnav-item${isActive ? ' active' : ''}`}>
          <LayoutGrid size={22} />
          Home
        </NavLink>
        <NavLink to="/leads" className={({ isActive }) => `bottomnav-item${isActive ? ' active' : ''}`}>
          <Users size={22} />
          Leads
        </NavLink>

        {/* Centre scan FAB */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button className="scan-fab" onClick={() => navigate('/scan')} title="Scan QR">
            <QrCode size={26} color="#fff" />
          </button>
        </div>

        <NavLink to="/my-qr" className={({ isActive }) => `bottomnav-item${isActive ? ' active' : ''}`}>
          <QrCode size={22} />
          My QR
        </NavLink>
        <NavLink to="/credits" className={({ isActive }) => `bottomnav-item${isActive ? ' active' : ''}`}>
          <Zap size={22} />
          Credits
        </NavLink>
      </nav>
    </div>
  );
}
