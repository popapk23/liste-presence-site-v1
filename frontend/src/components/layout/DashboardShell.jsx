import React from 'react';
import { Outlet } from 'react-router-dom';
import Icon from '../ui/Icon';
import SidebarContent from './SidebarContent';
import { useDashboardShell } from '../../hooks/useDashboardShell';

/**
 * Structure commune aux espaces délégué et élève :
 * menu latéral fixe sur grand écran, barre supérieure + tiroir sur mobile.
 */
const DashboardShell = ({ title, subtitle, brandIcon, navItems, theme }) => {
  const {
    user,
    displayName,
    initial,
    mobileMenuOpen,
    openMobileMenu,
    closeMobileMenu,
    handleLogout,
  } = useDashboardShell();

  const sidebarProps = {
    title,
    subtitle,
    brandIcon,
    navItems,
    theme,
    user,
    displayName,
    initial,
    onLogout: handleLogout,
  };

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-gray-200">
        <SidebarContent {...sidebarProps} />
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-3 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={openMobileMenu}
            aria-label="Ouvrir le menu"
            aria-expanded={mobileMenuOpen}
            className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>
          <p className="truncate text-sm font-semibold text-gray-900">{title}</p>
          <button
            type="button"
            onClick={openMobileMenu}
            aria-label="Ouvrir le menu du compte"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700"
          >
            {initial}
          </button>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu de navigation">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={closeMobileMenu}
            className="absolute inset-0 h-full w-full cursor-default bg-gray-900/50"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            <SidebarContent {...sidebarProps} onNavigate={closeMobileMenu} />
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardShell;
