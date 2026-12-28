import React from 'react';
import StatusAlert from '../ui/StatusAlert';
import Spinner from '../ui/Spinner';
import { useProfileForm } from '../../hooks/eleve/useProfileForm';

const INPUT_CLASS =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20';

/**
 * Formulaire de modification du compte élève (identifiant et mot de passe).
 * L'élève ne peut modifier que son propre compte (contrôle côté backend).
 */
const ProfileEditor = ({ user, onUserUpdated }) => {
  const {
    username,
    password,
    confirmPassword,
    status,
    saving,
    handleChange,
    handleSubmit,
  } = useProfileForm({ user, onUserUpdated });

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-gray-900">Identifiants de connexion</h2>
        <p className="mt-0.5 text-sm text-gray-500">
          Modifiez votre identifiant ou votre mot de passe. Laissez le mot de passe vide pour le
          conserver.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5 sm:px-6">
        <div>
          <label htmlFor="profile-username" className="mb-1 block text-sm font-medium text-gray-700">
            Identifiant
          </label>
          <input
            id="profile-username"
            name="username"
            type="text"
            value={username}
            onChange={handleChange}
            className={INPUT_CLASS}
            autoComplete="username"
            required
          />
        </div>

        <div>
          <label htmlFor="profile-password" className="mb-1 block text-sm font-medium text-gray-700">
            Nouveau mot de passe
          </label>
          <input
            id="profile-password"
            name="password"
            type="password"
            value={password}
            onChange={handleChange}
            placeholder="••••••••"
            className={INPUT_CLASS}
            autoComplete="new-password"
          />
        </div>

        <div>
          <label htmlFor="profile-confirm" className="mb-1 block text-sm font-medium text-gray-700">
            Confirmation du mot de passe
          </label>
          <input
            id="profile-confirm"
            name="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={handleChange}
            placeholder="••••••••"
            className={INPUT_CLASS}
            autoComplete="new-password"
            disabled={!password}
          />
        </div>

        {status && <StatusAlert type={status.type}>{status.text}</StatusAlert>}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:bg-emerald-300"
          >
            {saving && <Spinner className="h-4 w-4" />}
            {saving ? 'Enregistrement...' : 'Mettre à jour'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default ProfileEditor;
