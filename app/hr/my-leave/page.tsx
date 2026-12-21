'use client';
import StaffLeavePortal from '../../../components/StaffLeavePortal';
import HRLayout from '../../../components/HRLayout';

export default function MyLeavePage() {
  return (
    <HRLayout title="My Leave" breadcrumb="/hr/my-leave">
      <div className="space-y-5">
        <div className="bg-gradient-to-br from-purple-800 to-purple-600 rounded-xl shadow-sm p-6 text-white">
          <h1 className="text-2xl font-bold">My Leave</h1>
          <p className="text-purple-200 text-sm mt-1">View and manage leave requests for your department</p>
        </div>
        <StaffLeavePortal role="Employee" />
      </div>
    </HRLayout>
  );
}