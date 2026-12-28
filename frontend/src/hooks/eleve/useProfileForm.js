import { useCallback, useState } from 'react';
import { userService } from '../../services/user.service';
import { getApiErrorMessage } from '../../utils/apiError';

/**
 * État et validation du formulaire « Mon compte » de l'élève.
 * Seuls les champs modifiés sont envoyés à PUT /users/:id.
 */
export const useProfileForm = ({ user, onUserUpdated }) => {
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    if (name === 'username') setUsername(value);
    if (name === 'password') setPassword(value);
    if (name === 'confirmPassword') setConfirmPassword(value);
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (saving) return;
      setStatus(null);

      const trimmedUsername = username.trim();
      if (!trimmedUsername) {
        setStatus({ type: 'error', text: 'L\'identifiant est requis.' });
        return;
      }
      if (password && password !== confirmPassword) {
        setStatus({ type: 'error', text: 'Les deux mots de passe ne correspondent pas.' });
        return;
      }
      if (password && password.length < 4) {
        setStatus({ type: 'error', text: 'Le mot de passe doit contenir au moins 4 caractères.' });
        return;
      }

      const payload = {};
      if (trimmedUsername !== (user?.username || '')) payload.username = trimmedUsername;
      if (password) payload.password = password;

      if (Object.keys(payload).length === 0) {
        setStatus({ type: 'success', text: 'Aucune modification à enregistrer.' });
        return;
      }

      setSaving(true);
      try {
        const updated = await userService.update(user.id, payload);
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
        setStatus({
          type: 'error',
          text: getApiErrorMessage(err, 'Erreur lors de la mise à jour du profil.'),
        });
      } finally {
        setSaving(false);
      }
    },
    [username, password, confirmPassword, user, onUserUpdated, saving]
  );

  return {
    username,
    password,
    confirmPassword,
    status,
    saving,
    handleChange,
    handleSubmit,
  };
};
