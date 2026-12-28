import React, { memo } from 'react';
import Icon from '../ui/Icon';
import RoleBadge from '../ui/RoleBadge';
import { formatDateTime } from '../../utils/date';

/**
 * Ligne du tableau des utilisateurs (affichage seul).
 */
const UserTableRow = memo(({ user, disabled, onEdit, onDelete }) => (
  <tr className="transition-colors hover:bg-gray-50">
    <td className="px-4 py-3 font-medium text-gray-900 sm:px-6">{user.username}</td>
    <td className="px-4 py-3 sm:px-6">
      <RoleBadge role={user.role} />
    </td>
    <td className="hidden px-4 py-3 text-gray-600 sm:table-cell sm:px-6">
      {formatDateTime(user.created_at)}
    </td>
    <td className="px-4 py-3 text-right sm:px-6">
      <div className="flex justify-end gap-1">
        <button
          type="button"
          onClick={() => onEdit(user)}
          disabled={disabled}
          title="Modifier"
          aria-label={`Modifier ${user.username}`}
          className="rounded-lg p-2 text-indigo-600 transition-colors hover:bg-indigo-50 disabled:opacity-50"
        >
          <Icon name="edit" className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(user)}
          disabled={disabled}
          title="Supprimer"
          aria-label={`Supprimer ${user.username}`}
          className="rounded-lg p-2 text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
        >
          <Icon name="trash" className="h-4 w-4" />
        </button>
      </div>
    </td>
  </tr>
));

UserTableRow.displayName = 'UserTableRow';

export default UserTableRow;
