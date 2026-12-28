import React from 'react';
import PageHeader from '../../components/ui/PageHeader';
import HistoryTable from '../../components/eleve/HistoryTable';
import { useStudentHistory } from '../../hooks/eleve/useStudentHistory';

/**
 * Page « Historique » de l'élève.
 */
const HistoriquePage = () => {
  const { history, loading, refreshing, error, refresh } = useStudentHistory();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Historique"
        description="Retrouvez les séances auxquelles vous avez confirmé votre présence."
      />
      <HistoryTable
        history={history}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRefresh={refresh}
      />
    </div>
  );
};

export default HistoriquePage;
