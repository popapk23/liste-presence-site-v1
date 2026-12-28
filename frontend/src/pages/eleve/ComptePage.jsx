import React from 'react';
import PageHeader from '../../components/ui/PageHeader';
import ProfileEditor from '../../components/eleve/ProfileEditor';
import { useAuth } from '../../hooks/useAuth';

/**
 * Page « Mon compte » de l'élève.
 * Utilise la mise à jour du profil du contexte d'authentification pour que
 * le nom affiché dans le menu reste synchronisé.
 */
const ComptePage = () => {
  const { user, updateCurrentUser } = useAuth();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Mon compte"
        description="Gérez vos informations de connexion."
      />
      <ProfileEditor user={user} onUserUpdated={updateCurrentUser} />
    </div>
  );
};

export default ComptePage;
