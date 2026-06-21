import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--background)'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <span className="material-symbols-outlined filled"
            style={{ fontSize: 48, color: 'var(--primary)', animation: 'pulse 1.5s ease-in-out infinite' }}>
            local_library
          </span>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: 14 }}>Loading Bibliotech…</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'librarian' ? '/librarian' : '/student'} replace />;
  }

  return children;
}
