import { useCallback, useState } from 'react';

/**
 * État et soumission du formulaire de création d'un utilisateur.
 */
export const useUserCreateForm = ({ onSubmit, onSuccess, onClose }) => {
  const [formData, setFormData] = useState({ username: '', password: '', role: 'eleve' });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (saving) return;
      setSaving(true);
      setError(null);
      try {
        const created = await onSubmit({
          username: formData.username.trim(),
          password: formData.password,
          role: formData.role,
        });
        onSuccess?.(created);
      } catch (err) {
        setError(err.message || 'Erreur lors de la création de l\'utilisateur.');
      } finally {
        setSaving(false);
      }
    },
    [formData, onSubmit, onSuccess, saving]
  );

  const handleClose = useCallback(() => {
    if (!saving) onClose?.();
  }, [saving, onClose]);

  return { formData, error, saving, handleChange, handleSubmit, handleClose };
};
