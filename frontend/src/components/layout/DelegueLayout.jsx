import React from 'react';
import DashboardShell from './DashboardShell';

const NAV_ITEMS = [
  { to: '/delegue/seances', label: 'Séances', icon: 'calendar' },
  { to: '/delegue/utilisateurs', label: 'Utilisateurs', icon: 'users' },
];

/**
 * Layout de l'espace délégué (admin).
 * Les pages enfants sont rendues par le <Outlet /> du DashboardShell.
 */
const DelegueLayout = () => (
  <DashboardShell
    title="Espace Délégué"
    subtitle="Gestion des présences"
    brandIcon="calendar"
    navItems={NAV_ITEMS}
    theme="indigo"
  />
);

export default DelegueLayout;
