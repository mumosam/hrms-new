'use client';

import EmployeeLayout from '../../../components/EmployeeLayout';
import EmployeeAppraisalRecords from '../../../components/EmployeeAppraisalRecords';

export default function EmployeeAppraisalsPage() {
  return <EmployeeLayout title="My Appraisals"><div className="mb-6"><h1 className="text-2xl font-bold text-gray-800">My Appraisals</h1><p className="mt-1 text-sm text-gray-500">View and download appraisals and recommendations submitted by your HOD and HR.</p></div><EmployeeAppraisalRecords /></EmployeeLayout>;
}
