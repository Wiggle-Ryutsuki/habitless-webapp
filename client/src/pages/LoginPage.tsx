import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm.js';
import { useAuth } from '../context/AuthContext.js';

export const LoginPage: React.FC = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const statusMessage = (location.state as { statusMessage?: string } | null)?.statusMessage;

  useEffect(() => {
    if (!isLoading && user) {
      navigate(user.role === 'PROGRAM_MANAGER' ? '/manager' : '/calendar', { replace: true });
    }
  }, [user, isLoading, navigate]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1rem',
      padding: '1.5rem',
      backgroundColor: 'var(--powder-blush)',
    }}>
      {statusMessage && (
        <div
          role="status"
          style={{
            width: '100%',
            maxWidth: '440px',
            backgroundColor: '#eef6ee',
            color: '#1b5e20',
            border: '1px solid var(--golden-sand)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            textAlign: 'center',
          }}
        >
          {statusMessage}
        </div>
      )}
      <AuthForm mode="login" />
    </div>
  );
};

