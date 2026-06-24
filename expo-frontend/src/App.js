import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import LoginPage        from './pages/LoginPage';
import OTPPage          from './pages/OTPPage';
import CompleteProfile  from './pages/CompleteProfile';
import Dashboard        from './pages/Dashboard';
import ScanPage         from './pages/ScanPage';
import LeadsPage        from './pages/LeadsPage';
import LeadDetail       from './pages/LeadDetail';
import MyQRPage         from './pages/MyQRPage';
import CreditsPage      from './pages/CreditsPage';
import PublicProfile    from './pages/PublicProfile';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100dvh' }}>
      <div className="spinner" style={{ width:32, height:32 }} />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (user && !user.name) return <Navigate to="/complete-profile" replace />;
  return children;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user?.name) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: '#1a2236',
              color: '#f1f5f9',
              border: '1px solid #1f2d45',
              fontFamily: "'Inter', sans-serif",
              fontSize: '0.9rem',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/login"   element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/otp"     element={<GuestRoute><OTPPage /></GuestRoute>} />
          <Route path="/profile/:profileLink" element={<PublicProfile />} />

          {/* Semi-protected: logged in but profile incomplete */}
          <Route path="/complete-profile" element={<CompleteProfile />} />

          {/* Protected */}
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/scan"      element={<PrivateRoute><ScanPage /></PrivateRoute>} />
          <Route path="/leads"     element={<PrivateRoute><LeadsPage /></PrivateRoute>} />
          <Route path="/leads/:id" element={<PrivateRoute><LeadDetail /></PrivateRoute>} />
          <Route path="/my-qr"     element={<PrivateRoute><MyQRPage /></PrivateRoute>} />
          <Route path="/credits"   element={<PrivateRoute><CreditsPage /></PrivateRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
