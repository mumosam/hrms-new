import prisma from '@/lib/prisma';
import { gmailService } from '@/lib/gmailService';

function escapeHtml(value: string) {
  const replacements: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, char => replacements[char] || char);
}

export async function sendApplicantWorkflowEmail({
  employeeId,
  fallbackEmail,
  name,
  subject,
  message,
  link,
}: {
  employeeId: string;
  fallbackEmail?: string | null;
  name?: string | null;
  subject: string;
  message: string;
  link: string;
}) {
  try {
    const employee = await prisma.employee.findFirst({ where: { OR: [{ id: employeeId }, { employeeNumber: employeeId }] } });
    const user = await prisma.user.findFirst({
      where: { OR: [{ id: employeeId }, { employeeId }, ...(employee?.employeeNumber ? [{ employeeId: employee.employeeNumber }] : []), ...(employee?.email ? [{ email: employee.email }] : []), ...(fallbackEmail ? [{ email: fallbackEmail }] : [])] },
      select: { email: true, name: true },
    });
    const to = user?.email || employee?.email || fallbackEmail;
    if (!to) {
      console.warn(`Workflow email skipped: no applicant email found for ${employeeId}`);
      return false;
    }

    const applicantName = escapeHtml(name || user?.name || employee?.fullName || 'Applicant');
    const safeMessage = escapeHtml(message);
    const url = `${process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}${link}`;
    const result = await gmailService.sendEmail(to, subject, `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#25212a;line-height:1.6"><div style="max-width:620px;margin:24px auto;padding:24px;border:1px solid #eadfea;border-radius:12px"><h2 style="color:#801b70;margin-top:0">Uwezo Fund HRMS update</h2><p>Hello ${applicantName},</p><p>${safeMessage}</p><p><a href="${escapeHtml(url)}" style="display:inline-block;background:#801b70;color:white;padding:10px 16px;border-radius:6px;text-decoration:none">View in your portal</a></p><p style="font-size:12px;color:#777">This is an automated message from Uwezo Fund HRMS.</p></div></body></html>`);
    if (!result.success) console.error(`Could not email applicant ${to}: ${result.message}`);
    return result.success;
  } catch (error) {
    console.error(`Could not send workflow email for ${employeeId}:`, error);
    return false;
  }
}
