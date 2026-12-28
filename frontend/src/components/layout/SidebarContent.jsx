import React from 'react';
import { NavLink } from 'react-router-dom';
import Icon from '../ui/Icon';
import RoleBadge from '../ui/RoleBadge';
import { LAYOUT_THEMES } from './layoutThemes';

/**
 * Contenu du menu latéral, partagé entre la version bureau et le tiroir mobile.
 */
const SidebarContent = ({
  title,
  subtitle,
  brandIcon,
  navItems,
  theme,
  user,
  displayName,
  initial,
  onNavigate,
  onLogout,
}) => {
  const styles = LAYOUT_THEMES[theme] || LAYOUT_THEMES.indigo;

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-5">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.brandIcon}`}>
          <Icon name={brandIcon} className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900">{title}</p>
          <p className="truncate text-xs text-gray-500">{subtitle}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigation principale">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? styles.navActive : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            <Icon name={item.icon} className="h-5 w-5 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${styles.avatar}`}>
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900">{displayName}</p>
            <div className="mt-0.5">
              <RoleBadge role={user?.role} />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
        >
          <Icon name="logout" className="h-4 w-4" />
          Déconnexion
        </button>
      </div>
    </div>
  );
};

export default SidebarContent;
