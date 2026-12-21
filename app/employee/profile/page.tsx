'use client';
import EmployeeLayout from '../../../components/EmployeeLayout';
import ProfileEditor from '../../../components/ProfileEditor';
export default function EmployeeProfilePage() {
  return <EmployeeLayout title="My Profile"><ProfileEditor role="Employee" /></EmployeeLayout>;
}
