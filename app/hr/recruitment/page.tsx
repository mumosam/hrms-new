'use client';
import HRLayout from '../../../components/HRLayout';
import RecruitmentContent from './RecruitmentContent';

export default function RecruitmentPage() {
  return (
    <HRLayout title="Recruitment Management" breadcrumb="Recruitment">
      <RecruitmentContent />
    </HRLayout>
  );
}
