import React from 'react';
import DashboardShell from './DashboardShell';

const NAV_ITEMS = [
  { to: '/eleve/presence', label: 'Présence', icon: 'checkCircle' },
  { to: '/eleve/historique', label: 'Historique', icon: 'clock' },
  { to: '/eleve/compte', label: 'Mon compte', icon: 'user' },
];

/**
 * Layout de l'espace élève.
 * Trois pages dédiées : Présence, Historique et Mon compte.
 */
const EleveLayout = () => (
  <DashboardShell
    title="Espace Élève"
    subtitle="Mes présences"
    brandIcon="checkCircle"
    navItems={NAV_ITEMS}
    theme="emerald"
  />
);

export default EleveLayout;
