import { formatLeaveDays, LeaveRequest, LEAVE_POLICIES } from '../app/hr/leave/leaveData';
import { uwezoBrandCss, uwezoFooterHtml, uwezoLetterheadHtml } from './uwezoDocument';

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, character => HTML_ESCAPES[character]);
const dateOnly = (value?: string | Date | null) => {
  if (!value) return '';
  if (value instanceof Date) return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  return String(value).split('T')[0];
};
const formattedDate = (value?: string | Date | null) => {
  const raw = dateOnly(value);
  if (!raw) return 'Not recorded';
  const date = new Date(`${raw}T00:00:00`);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};
const yearBounds = (dateValue: string) => {
  const date = new Date(`${dateOnly(dateValue)}T00:00:00`);
  const startYear = date.getMonth() >= 6 ? date.getFullYear() : date.getFullYear() - 1;
  return { startYear, start: `${startYear}-07-01`, end: `${startYear + 1}-06-30`, previousStart: `${startYear - 1}-07-01`, previousEnd: `${startYear}-06-30` };
};
const approvedLeave = (item: LeaveRequest) => ['HOS Approved', 'Approved'].includes(item.status);

async function getComputationFigures(request: LeaveRequest, fallbackHistory: LeaveRequest[]) {
  let history = fallbackHistory;
  try {
    const response = await fetch(`/api/leave?employeeId=${encodeURIComponent(request.employeeId)}`, { credentials: 'same-origin' });
    if (response.ok) {
      const rows = await response.json();
      if (Array.isArray(rows)) history = rows.map((row: any) => ({ ...row, employee: row.employee || row.employeeName })) as LeaveRequest[];
    }
  } catch { /* Use the requests already loaded in the applicant or HR portal. */ }

  let policy: any = LEAVE_POLICIES.find(item => item.type.toLowerCase() === String(request.type).toLowerCase());
  try {
    const response = await fetch(`/api/leave-policies?type=${encodeURIComponent(request.type)}`, { credentials: 'same-origin' });
    if (response.ok) {
      const policies = await response.json();
      const saved = Array.isArray(policies) ? policies.find((item: any) => String(item.type).toLowerCase() === String(request.type).toLowerCase()) : null;
      if (saved) policy = { ...policy, ...saved };
    }
  } catch { /* Use the built-in policy as a fallback. */ }

  const { startYear, start, end, previousStart, previousEnd } = yearBounds(request.startDate);
  const employeeType = String(request.employeeType || '').toLowerCase();
  const isIntern = employeeType === 'intern';
  const entitlement = Number(isIntern ? policy?.internEntitlement : policy?.entitlement) || 0;
  const previousEntitlement = entitlement;
  const leaveType = String(request.type).toLowerCase();
  const sameEmployee = (item: LeaveRequest) => String(item.employeeId).toLowerCase() === String(request.employeeId).toLowerCase();
  const sameType = (item: LeaveRequest) => String(item.type).toLowerCase() === leaveType;
  const previousTaken = history.filter(item => item.id !== request.id && sameEmployee(item) && sameType(item) && approvedLeave(item) && dateOnly(item.startDate) >= previousStart && dateOnly(item.startDate) <= previousEnd).reduce((sum, item) => sum + Number(item.days || 0), 0);
  const carryLimit = Number(isIntern ? policy?.internMaxCarryover ?? policy?.maxCarryover : policy?.maxCarryover) || 0;
  const carriedForward = leaveType === 'annual' ? Math.min(carryLimit, Math.max(0, previousEntitlement - previousTaken)) : 0;
  const alreadyTaken = history.filter(item => item.id !== request.id && sameEmployee(item) && sameType(item) && approvedLeave(item) && dateOnly(item.startDate) >= start && dateOnly(item.startDate) <= end && dateOnly(item.endDate) < dateOnly(request.startDate)).reduce((sum, item) => sum + Number(item.days || 0), 0);
  return { history, policy, startYear, start, end, previousStart, previousEnd, entitlement, carriedForward, alreadyTaken, totalDue: entitlement + carriedForward, balanceDue: Math.max(0, entitlement + carriedForward - alreadyTaken - Number(request.days || 0)) };
}

function uwezoLeaveHeaderHtml(): string {
  return `${uwezoLetterheadHtml()}
    <div class="board-heading">UWEZO FUND OVERSIGHT BOARD</div>
    <div class="org-contact">
      <div>Lonrho House,<br/>16th Floor,<br/>Standard Street,<br/>Nairobi</div>
      <div class="center"><strong class="secretariat">SECRETARIAT</strong><span class="website-label">visit our website:</span><a href="https://www.uwezo.go.ke">https://www.uwezo.go.ke</a></div>
      <div class="right">P. O. Box 42009-00100,<br/>NAIROBI.<br/>E-MAIL:info@uwezo.go.ke</div>
    </div>`;
}

export async function downloadLeaveComputationSummaryForm(request: LeaveRequest, fallbackHistory: LeaveRequest[] = [], employeeName?: string): Promise<void> {
  const figures = await getComputationFigures(request, fallbackHistory);
  let hrSignature: string | null = null;
  let hrName = 'Head of Human Resource';
  try {
    const response = await fetch('/api/leave/office-stamp', { credentials: 'same-origin' });
    if (response.ok) {
      const config = await response.json();
      hrSignature = typeof config.signature === 'string' ? config.signature : null;
      hrName = typeof config.signatureName === 'string' && config.signatureName.trim() ? config.signatureName.trim() : hrName;
    }
  } catch { /* Continue with the HR sign-off placeholder if office settings are unavailable. */ }
  const leaveLabel = figures.policy?.label || `${request.type} Leave`;
  const startDate = formattedDate(request.startDate);
  const endDate = formattedDate(request.endDate);
  const resumeDateValue = request.endDate ? new Date(`${dateOnly(request.endDate)}T00:00:00`) : null;
  if (resumeDateValue) resumeDateValue.setDate(resumeDateValue.getDate() + 1);
  const resumeDate = resumeDateValue ? formattedDate(resumeDateValue) : 'Not recorded';
  const generatedDate = formattedDate(request.hosApprovedOn || request.approvedOn || new Date());
  const appDate = formattedDate(request.submittedOn);
  const reference = request.reference || request.id;
  const title = `${leaveLabel.toUpperCase()} APPROVAL`;
  const carryRow = String(request.type).toLowerCase() === 'annual' ? `<tr><td>Leave carried forward ${figures.previousStart.slice(0, 4)}/${figures.previousEnd.slice(0, 4)}</td><td>${formatLeaveDays(figures.carriedForward)}</td></tr>` : '';
  const annualNote = String(request.type).toLowerCase() === 'annual'
    ? `<p>Please note that annual leave commences from 1<sup>st</sup> July to 30<sup>th</sup> June of every financial year. Any balance in excess of 15 days as at 30<sup>th</sup> June, ${figures.end.slice(0, 4)} will be forfeited automatically in accordance with the Human Resource Policies &amp; Procedures Manual for the Public Service (May 2016) Section E.3 (2)(iv).</p>`
    : `<p>This computation reflects the ${escapeHtml(leaveLabel.toLowerCase())} entitlement and approved leave records available for the leave year ${figures.startYear}/${figures.startYear + 1}.</p>`;
  const style = `
    @page { size: A4 portrait; margin: 15mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Times New Roman', Times, serif; color: #111; background: #fff; font-size: 11pt; line-height: 1.35; }
    .page { position: relative; width: 180mm; min-height: 267mm; margin: 0 auto; padding: 0 0 20mm; }
    .ref-date { display: flex; justify-content: space-between; gap: 8mm; font-weight: bold; margin-bottom: 5mm; }
    .recipient { margin: 3mm 0 5mm; font-size: 12pt; }
    .org-contact { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); gap:4mm; align-items:start; padding:1mm 4mm 2mm; margin-bottom:1mm; font-size:8.5pt; line-height:1.15; }
    .org-contact .center { text-align:center; }
    .org-contact .right { text-align:right; }
    .org-contact .secretariat { display:block; margin-bottom:3mm; font-weight:bold; font-size:11pt; }
    .org-contact .website-label { display:block; margin-bottom:1mm; }
    .letterhead-rule { border-top:3px solid #000; width:100%; margin:1mm 0 2mm; }
    .board-heading { text-align:center; font-size:17pt; font-weight:bold; line-height:1.1; margin:1mm 0 2mm; text-transform:uppercase; color:#7381a4; -webkit-text-stroke:.35px #283b68; text-shadow:1px 1px #283b68; }
    .post-title { display: inline-block; border-bottom: 1px solid #000; padding: 0 2px 3px; margin-top: 1px; }
    h1 { text-align: left; font-size: 15pt; margin: 6mm 0 0; text-decoration: none; border-bottom: 1px solid #000; padding-bottom: 3px; display: inline-block; }
    ${uwezoBrandCss}
    .decision { font-size: 12pt; margin: 5mm 0; }
    .calculation-label { font-weight: bold; margin: 6mm 0 2mm; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 5mm; font-size: 11pt; }
    th, td { border: 1px solid #333; padding: 2.2mm 3mm; text-align: left; }
    th:last-child, td:last-child { width: 32mm; text-align: center; }
    th { font-weight: bold; }
    .note { font-size: 10pt; margin-top: 4mm; }
    .note p { margin: 0 0 3mm; }
    .signature { margin-top: 9mm; min-height: 34mm; }
    .signature img { display: block; max-height: 16mm; max-width: 60mm; object-fit: contain; margin-bottom: 1mm; }
    .signature-name { font-weight: bold; text-transform: uppercase; margin-top: 2mm; }
    .signature-role { font-weight: bold; text-transform: uppercase; }
  `;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Leave Computation Form - ${escapeHtml(reference)}</title><style>${style}</style></head><body><main class="page">
    ${uwezoLeaveHeaderHtml()}<div class="letterhead-rule"></div>
    <div class="ref-date"><span>Ref: ${escapeHtml(reference)}</span><span>${escapeHtml(generatedDate)}</span></div>
    <div class="recipient"><strong>${escapeHtml(employeeName || request.employee)}</strong><br/><span class="post-title">${escapeHtml(request.position || 'Staff member')}</span></div>
    <h1>${escapeHtml(title)}</h1>
    <p class="decision">Reference is made to your application dated <strong>${escapeHtml(appDate)}</strong>. This is to inform you that your request for <strong>${escapeHtml(formatLeaveDays(request.days))}</strong> day(s) leave has been approved to commence from <strong>${escapeHtml(startDate)}</strong> to <strong>${escapeHtml(endDate)}</strong>. You are therefore expected to resume duty on <strong>${escapeHtml(resumeDate)}</strong>.</p>
    <p class="calculation-label">This is computed as under:</p>
    <table><thead><tr><th>DETAILS</th><th>NO. OF DAYS</th></tr></thead><tbody>
      ${carryRow}
      <tr><td>${escapeHtml(leaveLabel)} due — ${figures.startYear}/${figures.startYear + 1}</td><td>${formatLeaveDays(figures.entitlement)}</td></tr>
      <tr><td>Total leave due — ${figures.startYear}/${figures.startYear + 1}</td><td>${formatLeaveDays(figures.totalDue)}</td></tr>
      <tr><td>Less leave already taken</td><td>${formatLeaveDays(figures.alreadyTaken)}</td></tr>
      <tr><td>Less leave now applied for</td><td>${formatLeaveDays(request.days)}</td></tr>
      <tr><td><strong>Balance due — ${figures.startYear}/${figures.startYear + 1}</strong></td><td><strong>${formatLeaveDays(figures.balanceDue)}</strong></td></tr>
    </tbody></table>
    <div class="note">${annualNote}</div>
    <div class="signature">${hrSignature ? `<img src="${escapeHtml(hrSignature)}" alt="HR signature"/>` : '<div style="height:16mm;border-bottom:1px dotted #333;width:60mm"></div>'}<p class="signature-name">${escapeHtml(hrName)}</p><p class="signature-role">FOR: HEAD OF SECRETARIAT</p><p>Signed on ${escapeHtml(generatedDate)}</p></div>
    ${uwezoFooterHtml()}
  </main></body></html>`;

  const filename = `Leave_Computation_${reference.replace(/[^a-z0-9_-]/gi, '_')}.pdf`;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', width: '794px', height: '1123px', border: '0' });
  document.body.appendChild(frame);
  try {
    await loadLibraries();
    const doc = frame.contentDocument;
    if (!doc) throw new Error('Unable to prepare the leave computation form.');
    doc.open(); doc.write(html); doc.close();
    await new Promise<void>(resolve => { if (doc.readyState === 'complete') resolve(); else frame.onload = () => resolve(); });
    await Promise.all(Array.from(doc.images).map(image => image.complete ? Promise.resolve() : new Promise<void>(resolve => { image.onload = () => resolve(); image.onerror = () => resolve(); })));
    await new Promise(resolve => setTimeout(resolve, 250));
    // @ts-ignore
    const { jsPDF } = window.jspdf;
    // @ts-ignore
    const canvas = await html2canvas(doc.querySelector('.page'), { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' });
    const pdf = new jsPDF('p', 'mm', 'a4');
    const scale = Math.min(180 / canvas.width, 267 / canvas.height);
    const width = canvas.width * scale; const height = canvas.height * scale;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (210 - width) / 2, 15, width, height);
    pdf.save(filename);
  } catch (error) {
    console.error('Leave computation form PDF generation failed:', error);
  } finally { frame.remove(); }
}

function buildHtmlContent(request: LeaveRequest, currentEmployeeName?: string): string {
  const formatDate = (value?: string) => value ? new Date(`${String(value).split('T')[0]}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Not recorded';
  const today = formatDate(request.submittedOn);
  const hodApproved = request.status === 'HOD Approved' || request.status === 'HOS Approved' || request.status === 'Approved' || request.reviewBy?.toLowerCase().includes('(hos)') === true;
  const hodReason = request.reviewComment?.replace(/^HOD Review Requested:\s*/i, '') || request.rejectionReason || 'Not provided';
  const hodRecommended = request.hodRecommendation === 'recommended' || (!request.hodRecommendation && hodApproved);
  const hodNotRecommended = request.hodRecommendation === 'not-recommended';
  const savedRecommendationDetails = request.hodRecommendationDetails || request.handoverNotes || '';
  const hodDetails = hodNotRecommended
    ? request.hodRecommendationDetails || hodReason || 'Not provided'
    : savedRecommendationDetails.startsWith('Arrangements will be made for the performance of the duties') ? '' : savedRecommendationDetails;
  const leaveType = (LEAVE_POLICIES.find(policy => policy.type === request.type)?.label || request.type || 'Annual').replace(/\s+leave$/i, '');
  const salaryMethod = request.salaryPaymentMethod || (request.bankAccount ? 'bank' : '');

  const displayName = currentEmployeeName || request.employee;

  const startObj = new Date(request.startDate);
  const startStr = startObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const style = `
    @page { size: A4 portrait; margin: 15mm 15mm 15mm 15mm; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; color: #000; background: #fff; line-height: 1.35; }
    .page { position: relative; width: 100%; max-width: 180mm; min-height: 267mm; margin: 0 auto; padding: 0 0 20mm; page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    ${uwezoBrandCss}
    
    .logo-row { text-align: center; margin-bottom: 0; display: flex; justify-content: center; align-items: center; width: 100%; }
    .logo-img { width: 100%; height: auto; max-height: 56mm; object-fit: contain; display: block; margin: 0 auto; }
    .org-contact { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 4mm; align-items: start; padding: 1mm 4mm 2mm; margin-bottom: 3mm; font-size: 8.5pt; line-height: 1.15; }
    .org-contact .center { text-align: center; }
    .org-contact .right { text-align: right; }
    .org-contact .secretariat { display: block; margin-bottom: 3mm; font-weight: bold; font-size: 11pt; }
    .org-contact .website-label { display: block; margin-bottom: 1mm; }
    .letterhead-rule { border-top: 3px solid #000; width: 100%; margin: 1mm 0 2mm; }
    .board-heading { text-align: center; font-size: 17pt; font-weight: bold; line-height: 1.1; margin: 1mm 0 2mm; text-transform: uppercase; color: #7381a4; -webkit-text-stroke: .35px #283b68; text-shadow: 1px 1px #283b68; }
    
    .title-main { text-align: center; font-size: 12pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; margin: 5px 0; }
    .title-sub { text-align: center; font-size: 10pt; font-weight: normal; margin-bottom: 10px; }
    
    .emp-details { margin-left: auto; border-collapse: collapse; font-size: 11pt; }
    .emp-details th { text-align: right; font-weight: bold; padding: 1px 8px 4px 0; white-space: nowrap; vertical-align: bottom; }
    .emp-details td { border-bottom: 1px dotted #000; min-width: 62mm; text-align: left; font-weight: bold; padding: 0 4px 4px; vertical-align: bottom; }
    .field-dotted { display: inline-block; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; line-height: 1.1; }
    .field-dotted.mid { min-width: 200px; }
    .field-dotted.long { min-width: 300px; }
    .field-dotted.xl { min-width: 225px; }
    
    .address-block { font-size: 11pt; line-height: 1.3; margin: 0 0 8px 0; }
    .address-block p { margin: 1px 0; }
    .address-block .thro { margin-top: 5px; }
    .address-block .thro-line { margin-left: 25px; }
    .address-block .dotted-fixed-line { display: inline-block; width: 85%; border-bottom: 1px dotted #000; padding: 0 5px 3px; vertical-align: bottom; }
    
    .app-title { font-size: 14pt; font-weight: bold; text-align: center; margin: 8px 0 1px 0; }
    .app-sub { font-size: 10pt; font-style: italic; margin-bottom: 6px; text-align: center; }
    
    .part-title { font-size: 12pt; font-weight: bold; margin: 8px 0 2px 0; text-transform: uppercase; text-align: center; }
    .part-sub { font-size: 10pt; font-style: italic; margin-bottom: 5px; text-align: center; }
    
    .form-line { margin: 3px 0; font-size: 10.5pt; line-height: 1.35; }
    .form-line .dotted { display: inline-block; min-width: 80px; border-bottom: 1px dotted #000; padding: 0 5px 4px; text-align: center; vertical-align: baseline; }
    .form-line .dotted-long { display: inline-block; min-width: 250px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .form-line .dotted-xl { display: inline-block; min-width: 400px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .form-line .dotted-xxl { display: inline-block; min-width: 500px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .form-line .dotted-24 { display: inline-block; min-width: 250px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    
    .form-line .fixed-blank { display: inline-block; min-width: 250px; padding: 0 5px; border-bottom: none; }
    .form-line .fixed-blank-xl { display: inline-block; min-width: 400px; padding: 0 5px; border-bottom: none; }
    .form-line .fixed-blank-xxl { display: inline-block; min-width: 500px; padding: 0 5px; border-bottom: none; }
    
    .checkbox-line { font-size: 10.5pt; margin: 2px 0; line-height: 1.35; }
    .salary-option { display: inline-flex; width: 18px; height: 18px; align-items: center; justify-content: center; vertical-align: -3px; margin-right: 5px; }
    .salary-option .radio { display: inline-flex; width: 16px; height: 16px; border: 1.5px solid #000; border-radius: 50%; align-items: center; justify-content: center; box-sizing: border-box; }
    .salary-option .radio.selected::after { content: ''; display: block; width: 8px; height: 8px; border-radius: 50%; background: #000; }
    .checkbox-line .fixed-blank-xl { display: inline-block; min-width: 400px; padding: 0 5px; border-bottom: none; margin-left: 5px; }
    .checkbox-line .fixed-blank-station { display: inline-block; min-width: 120px; padding: 0 5px; border-bottom: none; }
    
    .signature-section { margin-top: 8px; }
    .signature-section .dotted { display: inline-block; min-width: 120px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .signature-section .dotted-sig { display: inline-block; min-width: 150px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    
    .hod-section { font-size: 12pt; line-height: 2; margin: 10px 0; }
    .hod-section .dotted-full { display: inline-block; width: 100%; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .hod-section .dotted-long { display: inline-block; min-width: 250px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .hod-section .dotted-mid { display: inline-block; min-width: 200px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .hod-section .dotted-xl { display: inline-block; min-width: 225px; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    .hod-section .dotted-half { display: inline-block; width: 45%; border-bottom: 1px dotted #000; padding: 0 5px 4px; vertical-align: baseline; }
    
    .sig-block { display: flex; justify-content: space-between; margin-top: 15px; font-size: 12pt; flex-wrap: wrap; gap: 10px; }
    .sig-block .dotted { display: inline-block; min-width: 100px; border-bottom: 1px dotted #000; padding: 0 5px 6px; vertical-align: bottom; }
    .sig-block .dotted-sig { display: inline-block; min-width: 120px; border-bottom: 1px dotted #000; padding: 0 5px 6px; vertical-align: bottom; }

    .signature-slot { display: inline-flex; align-items: center; justify-content: center; vertical-align: middle; height: 14mm; width: 58mm; border-bottom: 1px dotted #000; }
    .signature-slot img { display: block; max-width: 55mm; max-height: 12mm; width: auto; height: auto; object-fit: contain; }
    .partiii-signoff { display: flex; align-items: center; justify-content: space-between; gap: 8mm; height: 18mm; margin: 5mm 0 2mm; white-space: nowrap; }
    .partiii-head { margin-top: 3mm; min-height: 9mm; }
    
    .delegation-section { margin-top: 5px; font-size: 12pt; }
    .delegation-section .dotted { display: inline-block; min-width: 150px; border-bottom: 1px dotted #000; padding: 0 5px 3px; vertical-align: bottom; }
    .delegation-section .fixed-blank { display: inline-block; min-width: 150px; padding: 0 5px; border-bottom: none; }
    
    .delete-note { font-size: 10pt; color: #666; font-style: italic; margin-top: 5px; }
    
    @media print { body { padding: 0; } .page { padding: 0; } }
  `;

  // ==================== PAGE 1 ====================
  let html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Leave_Application_${request.id}</title>
  <style>${style}</style>
</head>
<body>`;

  html += `<div class="page">`;
  
  // Logo
  html += uwezoLeaveHeaderHtml();

  // Employee details
  html += `<div class="letterhead-rule"></div>`;
  html += `<table class="emp-details"><tbody>
    <tr><th>Name</th><td>${displayName}</td></tr>
    <tr><th>P/No.</th><td>${request.payrollNumber || request.employeeId || 'Not recorded'}</td></tr>
    <tr><th>Designation</th><td>${request.position || 'Not recorded'}</td></tr>
    <tr><th>Date</th><td>${today}</td></tr>
  </tbody></table>`;

  // REPLACED RECIPIENT ADDRESS
  html += `<div class="address-block">
    <p><strong>Head of Secretariat</strong></p>
    <p><strong>Uwezo Fund Oversight Board</strong></p>
    <p>P.O. Box 42009 – 00100, Nairobi</p>
  </div>`;

  // Application title
  html += `<div class="app-title">APPLICATION FOR ${leaveType.toUpperCase()} LEAVE</div>`;
  // REPLACED 30 DAYS TO 14 DAYS
  html += `<div class="app-sub">(To be submitted at least 14 days before the leave is due)</div>`;

  // PART 1
  html += `<div class="part-title">PART I</div>`;
  html += `<div class="part-sub">(To be Completed by the Applicant)</div>`;

  // Item 1
  html += `<div class="form-line">
    <span>1. I wish to apply for</span>
    <span class="dotted" style="min-width:80px;"><strong>${request.days == null ? 'Not recorded' : formatLeaveDays(request.days)}</strong></span>
    <span> days ${leaveType.toLowerCase()} leave beginning on</span>
    <span class="dotted" style="min-width:120px;"><strong>${startStr}</strong></span>
  </div>`;
  html += `<div class="form-line">The last leave taken by me was from <span class="dotted" style="min-width:120px;">${formatDate(request.previousLeaveFrom)}</span> to <span class="dotted" style="min-width:120px;">${formatDate(request.previousLeaveTo)}</span>.</div>`;

  // Item 2 (REPLACED EMPTY SPACES WITH DOTTED LINES)
  html += `<div class="form-line">
    <span>2. My leave address will be:</span>
  </div>`;
  html += `<div class="form-line" style="margin-left:25px;">
    <span class="dotted-xxl"><strong>${request.applicantLeaveAddress || request.addressWhileAway || 'Not recorded'}</strong></span>
  </div>`;
  html += `<div class="form-line" style="margin-left:25px;"><span class="dotted-xxl">&nbsp;</span></div>`;

  // Item 3
  html += `<div class="form-line">3. During the period of leave my salary should:</div>`;
  html += `<div class="checkbox-line"><span class="salary-option"><span class="radio ${salaryMethod === 'bank' ? 'selected' : ''}"></span></span>Continue to be paid into my bank account</div>`;
  html += `<div class="checkbox-line"><span class="salary-option"><span class="radio ${salaryMethod === 'address' || salaryMethod === 'payroll' ? 'selected' : ''}"></span></span>Be paid at the following address: <span class="dotted-xl">${salaryMethod === 'address' ? (request.salaryPaymentAddress || request.addressWhileAway || 'Not recorded') : salaryMethod === 'payroll' ? (request.salaryPaymentStation || 'Not recorded') : ''}</span></div>`;

  // Items 4 and 5
  html += `<div class="form-line" style="margin-top:5px;">4. As I am taking not less than one-half of my annual leave due to me, I wish to <strong>${request.salaryAdvanceRequested ? 'receive' : 'do not wish to receive'}</strong> my pay for the month of three days before the date of commencement of leave in terms of Regulations H (12) of the Code of Regulations.</div>`;
  html += `<div class="form-line">5. I understand that I will require permission from the Chief Executive Officer should I desire to spend leave outside Kenya in accordance with Civil Service Regulations.</div>`;

  html += `<div class="signature-section"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><div><strong>Date</strong> <span class="dotted" style="min-width:120px;">${today}</span></div><div style="text-align:right;">${request.applicantSignature ? `<img src="${request.applicantSignature}" style="max-width:150px;max-height:40px;vertical-align:middle" />` : '<span class="dotted-sig">&nbsp;</span>'}<br/><strong>Signature of Applicant</strong></div></div></div>`;

  html += uwezoFooterHtml();
  html += `</div>`; // END PAGE 1

  // ==================== PAGE 2 ====================
  html += `<div class="page">`;

  // PART II
  html += `<div class="part-title">PART II</div>
    <div class="part-sub">(To be Completed by Head of Department)</div>
    <div class="hod-section">
      <div>6. (a) <strong>${hodRecommended ? '✓ ' : ''}Recommended.</strong> Arrangements will be made for the performance of the duties of the officer during</div>
      <div style="margin-left:31px">his/her absence.</div>
      <div style="margin:3px 0 8px 31px"><span class="dotted-full">${hodRecommended ? hodDetails : 'Not applicable'}</span></div>
      <div style="margin-top:6px">(b) <strong>${hodNotRecommended ? '✓ ' : ''}Not Recommended</strong> for the following reasons:</div>
      <div style="margin-left:31px"><span class="dotted-full">${hodNotRecommended ? hodDetails : 'Not applicable'}</span></div>
      <div style="margin-left:31px"><span class="dotted-full">${hodNotRecommended ? hodDetails : 'Not applicable'}</span></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:8px;font-size:12pt;margin-top:8px;white-space:nowrap">
      <div><strong>Division/Section/Unit</strong> <span class="field-dotted mid">${request.dept || 'Not recorded'}</span></div>
      <div><strong>Signed</strong> <span class="signature-slot">${request.hodSignature ? `<img src="${request.hodSignature}" alt="Head of Department signature" />` : ''}</span></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12pt;margin-top:4px">
      <div><strong>Date</strong> <span class="field-dotted mid">${formatDate(request.hodApprovedOn)}</span></div>
      <div><strong>Designation</strong> <span class="field-dotted mid">${request.hodDesignation || 'Not recorded'}</span></div>
    </div>
    <div class="hod-section" style="margin-top:10px">7. Leave allowance will be paid in accordance with prevailing regulations.</div>`;

  html += `<div class="part-title" style="margin-top:12px">PART III</div>
    <div class="part-sub">(To be Completed by the Head of Secretariat where applicable)</div>
    <div class="hod-section"><strong>This application is approved</strong></div>
    <div class="partiii-signoff">
      <div><strong>Date</strong> <span class="field-dotted mid">${formatDate(request.hosApprovedOn)}</span></div>
      <div><strong>Signed</strong> <span class="signature-slot">${request.hosSignature ? `<img src="${request.hosSignature}" alt="Head of Secretariat signature" />` : ''}</span></div>
    </div>
    <div class="partiii-head"><strong>Head of Secretariat</strong> <span class="field-dotted xl">${(request.hosApprovedBy || 'Not recorded').replace(/\s*\(HOS\)/i, '')}</span></div>`;

  html += uwezoFooterHtml();
  html += `</div>`; // END PAGE 2
  html += `</body></html>`;

  return html;
}

// Load libraries dynamically and generate PDF
let librariesLoaded = false;
let pendingPromise: Promise<void> | null = null;

async function loadLibraries(): Promise<void> {
  if (librariesLoaded) return;
  
  if (pendingPromise) return pendingPromise;
  
  pendingPromise = new Promise<void>((resolve, reject) => {
    let loadedCount = 0;
    const totalLibraries = 2;
    
    function checkComplete() {
      loadedCount++;
      if (loadedCount === totalLibraries) {
        librariesLoaded = true;
        pendingPromise = null;
        resolve();
      }
    }
    
    const canvasScript = document.createElement('script');
    canvasScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    canvasScript.onload = checkComplete;
    canvasScript.onerror = () => {
      reject(new Error('Failed to load html2canvas'));
    };
    document.head.appendChild(canvasScript);
    
    const pdfScript = document.createElement('script');
    pdfScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    pdfScript.onload = checkComplete;
    pdfScript.onerror = () => {
      reject(new Error('Failed to load jspdf'));
    };
    document.head.appendChild(pdfScript);
  });
  
  return pendingPromise;
}

export async function downloadLeaveComputationForm(request: LeaveRequest, _hrName?: string, currentEmployeeName?: string): Promise<void> {
  const html = buildHtmlContent(request, currentEmployeeName);
  const filename = `Leave_Application_${request.id}.pdf`;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', width: '794px', height: '1123px', border: '0' });
  document.body.appendChild(frame);
  
  try {
    await loadLibraries();
    const frameDocument = frame.contentDocument;
    if (!frameDocument) throw new Error('Unable to prepare the leave form document.');
    frameDocument.open(); frameDocument.write(html); frameDocument.close();
    await new Promise<void>((resolve, reject) => {
      if (frameDocument.readyState === 'complete') resolve();
      else { frame.onload = () => resolve(); frame.onerror = () => reject(new Error('Unable to load the leave form.')); }
    });
    const images = frameDocument.querySelectorAll('img');
    await Promise.all(Array.from(images).map(img => {
      if (img.complete && img.naturalHeight !== 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        if (img.complete) resolve();
      });
    }));
    
    await new Promise<void>((resolve) => setTimeout(resolve, 500));
    
    // @ts-ignore
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pages = Array.from(frameDocument.querySelectorAll<HTMLElement>('.page'));
    for (const [index, page] of pages.entries()) {
      // @ts-ignore
      const canvas = await html2canvas(page, { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' });
      const maxWidth = 180;
      const maxHeight = 267;
      const scale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
      const imageWidth = canvas.width * scale;
      const imageHeight = canvas.height * scale;
      if (index > 0) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (210 - imageWidth) / 2, 15, imageWidth, imageHeight);
    }
    
    pdf.save(filename);
  } catch (error) {
    console.error('PDF generation failed:', error);
    console.error('Leave form PDF could not be generated; no app page styles were changed.');
  } finally {
    frame.remove();
  }
}

