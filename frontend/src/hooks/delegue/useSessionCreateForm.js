import { useCallback, useState } from 'react';

/**
 * État et validation du formulaire de création de séance.
 * @param {{onSubmit: Function, onSuccess?: Function, onClose: Function}} params
 */
export const useSessionCreateForm = ({ onSubmit, onSuccess, onClose }) => {
  const [values, setValues] = useState({ cours_name: '', date: '' });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (saving) return;
      setSaving(true);
      setError(null);
      try {
        const created = await onSubmit({
          cours_name: values.cours_name.trim(),
          date: values.date,
        });
        onSuccess?.(created);
      } catch (err) {
        setError(err.message || 'Erreur lors de la création de la séance.');
      } finally {
        setSaving(false);
      }
    },
    [onSubmit, onSuccess, saving, values]
  );

  const handleClose = useCallback(() => {
    if (!saving) onClose?.();
  }, [saving, onClose]);

  return { values, error, saving, handleChange, handleSubmit, handleClose };
};
