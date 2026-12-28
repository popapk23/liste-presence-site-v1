import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';

/**
 * Logique commune des layouts (délégué et élève) :
 * ouverture du menu mobile, fermeture au clavier et déconnexion.
 */
export const useDashboardShell = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openMobileMenu = useCallback(() => setMobileMenuOpen(true), []);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/login', { replace: true });
  }, [logout, navigate]);

  const displayName = user?.username || 'invité';
  const initial = (displayName.trim()[0] || '?').toUpperCase();

  return {
    user,
    displayName,
    initial,
    mobileMenuOpen,
    openMobileMenu,
    closeMobileMenu,
    handleLogout,
  };
};
