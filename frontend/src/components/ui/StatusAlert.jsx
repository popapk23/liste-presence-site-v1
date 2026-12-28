import React from 'react';
import Icon from './Icon';

const STYLES = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-red-200 bg-red-50 text-red-700',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-800',
};

/**
 * Bandeau de retour d'information (succès, erreur ou information).
 * @param {{type?: 'success'|'error'|'info', children?: React.ReactNode, onClose?: () => void, className?: string}} props
 */
const StatusAlert = ({ type = 'error', children, onClose, className = '' }) => {
  if (!children) return null;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${STYLES[type] || STYLES.error} ${className}`}
    >
      <span className="min-w-0 break-words">{children}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="-mr-1 shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
          aria-label="Masquer le message"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export default StatusAlert;
