'use client';
import HRLayout from '../../../components/HRLayout';
import PayrollContent from './PayrollContent';

export default function PayrollPage() {
  return (
    <HRLayout title="Payroll" breadcrumb="Payroll">
      <PayrollContent />
    </HRLayout>
  );
}
