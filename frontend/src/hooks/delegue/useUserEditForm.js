import { useCallback, useState } from 'react';

/**
 * État et soumission du formulaire de modification d'un utilisateur.
 * Le mot de passe reste inchangé lorsqu'il est laissé vide.
 */
export const useUserEditForm = ({ user, onSubmit, onClose }) => {
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleUsernameChange = useCallback((event) => setUsername(event.target.value), []);
  const handlePasswordChange = useCallback((event) => setPassword(event.target.value), []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (saving) return;

      const trimmedUsername = username.trim();
      if (!trimmedUsername) {
        setError('L\'identifiant est requis.');
        return;
      }

      setSaving(true);
      setError(null);
      const payload = { username: trimmedUsername };
      if (password) payload.password = password;

      try {
        await onSubmit(payload);
      } catch (err) {
        setError(err.message || 'Erreur lors de la modification de l\'utilisateur.');
      } finally {
        setSaving(false);
      }
    },
    [username, password, onSubmit, saving]
  );

  const handleClose = useCallback(() => {
    if (!saving) onClose?.();
  }, [saving, onClose]);

  return {
    username,
    password,
    error,
    saving,
    handleUsernameChange,
    handlePasswordChange,
    handleSubmit,
    handleClose,
  };
};
