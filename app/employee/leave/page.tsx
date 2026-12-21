'use client';
import EmployeeLayout from '../../../components/EmployeeLayout';
import StaffLeavePortal from '../../../components/StaffLeavePortal';
export default function EmployeeLeavePage() {
  return <EmployeeLayout title="My Leave"><StaffLeavePortal role="Employee" /></EmployeeLayout>;
}
