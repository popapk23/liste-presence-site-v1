import React from 'react';

/**
 * Badge d'état d'une séance : ouverte (verte) ou fermée (grise).
 * @param {{isOpen: boolean}} props
 */
const SessionStatusBadge = ({ isOpen }) => (
  <span
    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
      isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
    }`}
  >
    <span
      className={`h-1.5 w-1.5 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-gray-400'}`}
      aria-hidden="true"
    />
    {isOpen ? 'Ouverte' : 'Fermée'}
  </span>
);

export default SessionStatusBadge;
