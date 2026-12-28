import React from 'react';
import PageHeader from '../../components/ui/PageHeader';
import PresenceStatusCard from '../../components/eleve/PresenceStatusCard';
import { useStudentPresence } from '../../hooks/eleve/useStudentPresence';

/**
 * Page « Présence » de l'élève.
 * Interface focalisée sur une seule action : confirmer la séance en cours.
 */
const PresencePage = () => {
  const {
    activeSession,
    isOpen,
    checking,
    confirming,
    confirmedEntry,
    isConfirmed,
    feedback,
    error,
    confirm,
  } = useStudentPresence();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Présence"
        description="Confirmez votre présence à la séance en cours."
      />
      <PresenceStatusCard
        checking={checking}
        activeSession={activeSession}
        isOpen={isOpen}
        isConfirmed={isConfirmed}
        confirmedEntry={confirmedEntry}
        confirming={confirming}
        feedback={feedback}
        error={error}
        onConfirm={confirm}
      />
    </div>
  );
};

export default PresencePage;
