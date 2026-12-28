import { useCallback, useState } from 'react';
import { parseUserImportFile } from '../../utils/userImportParser';
import { getApiErrorMessage } from '../../utils/apiError';

/**
 * État et soumission du formulaire d'import massif d'utilisateurs.
 * Le fichier est analysé côté client avant d'envoyer la liste au backend.
 */
export const useUserImportForm = ({ onSubmit, onSuccess, onClose }) => {
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [importing, setImporting] = useState(false);

  const handleFileChange = useCallback((event) => {
    setFile(event.target.files?.[0] || null);
    setError(null);
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (importing) return;
      if (!file) {
        setError('Veuillez sélectionner un fichier JSON ou CSV.');
        return;
      }

      setImporting(true);
      setError(null);
      try {
        const users = await parseUserImportFile(file);
        const result = await onSubmit(users);
        onSuccess?.(result);
      } catch (err) {
        setError(
          err instanceof SyntaxError
            ? 'Fichier illisible : syntaxe JSON invalide.'
            : getApiErrorMessage(err, 'Erreur lors de l\'importation.')
        );
      } finally {
        setImporting(false);
      }
    },
    [file, importing, onSubmit, onSuccess]
  );

  const handleClose = useCallback(() => {
    if (!importing) onClose?.();
  }, [importing, onClose]);

  return { file, error, importing, handleFileChange, handleSubmit, handleClose };
};
