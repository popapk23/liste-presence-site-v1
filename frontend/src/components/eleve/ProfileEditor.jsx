import React, { useState } from 'react';
import { useUserManagement } from '../../hooks/useUserManagement';

/**
 * Composant Mon Compte — Édition du profil de l'élève connecté.
 * PUT /api/users/:id — l'élève ne peut modifier QUE son propre compte
 * (le backend renvoie 403 sinon).
 * Le mot de passe est optionnel ; confirmation requise si renseigné.
 */
const ProfileEditor = ({ user, onUserUpdated }) => {
  const { updateUser } = useUserManagement();
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState(null); // { type: 'success'|'error', text }
  const [saving, setSaving] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'username') setUsername(value);
    if (name === 'password') setPassword(value);
    if (name === 'confirmPassword') setConfirmPassword(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);

    // Validations client
    if (password && password !== confirmPassword) {
      setStatus({ type: 'error', text: 'Les deux mots de passe ne correspondent pas.' });
      return;
    }
    if (password && password.length < 4) {
      setStatus({ type: 'error', text: 'Le mot de passe doit contenir au moins 4 caractères.' });
      return;
    }

    setSaving(true);
    try {
      // Mot de passe vide = inchangé (on n'envoie que les champs modifiés)
      const payload = {};
      if (username !== user?.username) payload.username = username.trim();
      if (password) payload.password = password;

      if (Object.keys(payload).length === 0) {
        setStatus({ type: 'success', text: 'Aucune modification à enregistrer.' });
        return;
      }

      const updated = await updateUser(user.id, payload);
      // Correction de l'utilisateur local (localStorage + état du hook useAuth)
      onUserUpdated?.(updated);

      setUsername(updated.username);
      setPassword('');
      setConfirmPassword('');
      setStatus({
        type: 'success',
        text: password
          ? 'Vos informations ont été mises à jour (mot de passe modifié).'
          : 'Vos informations ont été mises à jour.',
      });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-800">Mon Compte</h2>
        <p className="text-xs text-gray-500">Modifiez votre identifiant ou votre mot de passe de connexion.</p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        <div className="md:col-span-1">
          <label htmlFor="profile-username" className="block text-xs font-medium text-gray-500 mb-1">Identifiant</label>
          <input
            id="profile-username"
            name="username"
            type="text"
            value={username}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            required
          />
        </div>
        <div className="md:col-span-1">
          <label htmlFor="profile-password" className="block text-xs font-medium text-gray-500 mb-1">Nouveau mot de passe</label>
          <input
            id="profile-password"
            name="password"
            type="password"
            value={password}
            onChange={handleInputChange}
            placeholder="••••••••"
            autoComplete="new-password"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>
        <div className="md:col-span-1">
          <label htmlFor="profile-confirm" className="block text-xs font-medium text-gray-500 mb-1">Confirmation</label>
          <input
            id="profile-confirm"
            name="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={handleInputChange}
            placeholder="••••••••"
            autoComplete="new-password"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            disabled={!password}
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors disabled:bg-emerald-300"
        >
          {saving ? 'Enregistrement...' : 'Mettre à jour'}
        </button>

        {(status || (!password && confirmPassword)) && (
          <div className={`md:col-span-4 p-3 text-sm rounded-lg border ${
            (status?.type || 'error') === 'success'
              ? 'text-green-700 bg-green-50 border-green-200'
              : 'text-red-600 bg-red-50 border-red-200'
          }`}>
            {status?.text || 'La confirmation ne correspond pas au mot de passe.'}
          </div>
        )}
      </form>
    </div>
  );
};

export default ProfileEditor;
