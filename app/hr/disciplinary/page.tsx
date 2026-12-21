import HRLayout from '../../../components/HRLayout';
import DisciplinaryContent from './DisciplinaryContent';

export default function DisciplinaryPage() {
  return (
    <HRLayout title="Disciplinary Cases" breadcrumb="HR Modules">
      <div className="-m-4 lg:-m-6">
        <DisciplinaryContent />
      </div>
    </HRLayout>
  );
}
