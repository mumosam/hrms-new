'use client';

import InternLayout from '../../../components/InternLayout';
import InternAppraisalRecords from '../../../components/InternAppraisalRecords';

export default function InternAppraisalsPage() {
  return <InternLayout title="Quarterly evaluations"><div className="mb-6"><h1 className="text-2xl font-bold text-gray-800">Quarterly evaluations</h1><p className="mt-1 text-sm text-gray-500">View and download evaluations submitted by your HOD.</p></div><InternAppraisalRecords audience="intern" /></InternLayout>;
}
