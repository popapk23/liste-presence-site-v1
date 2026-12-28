import React from 'react';
import { getRoleLabel } from '../../utils/roles';

const ROLE_STYLES = {
  delegue: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  eleve: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

/**
 * Badge coloré affichant le rôle d'un utilisateur.
 * @param {{role?: string}} props
 */
const RoleBadge = ({ role }) => (
  <span
    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
      ROLE_STYLES[role] || 'bg-gray-100 text-gray-600 ring-gray-200'
    }`}
  >
    {getRoleLabel(role)}
  </span>
);

export default RoleBadge;
