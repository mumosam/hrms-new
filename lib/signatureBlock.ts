export type SignatureRecord = {
  appraiseeSignature?: string | null;
  appraiseeSignedAt?: string | null;
  supervisorSignature?: string | null;
  supervisorSignedAt?: string | null;
  supervisorComment?: string | null;
};

const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character] || character));
const signedDate = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-GB') : '__________________';
const inkHtml = (value?: string | null) => value?.startsWith('data:image') ? `<img src="${value}" alt="Signature" width="150" height="30" style="width:40mm;height:8mm;max-width:40mm;max-height:8mm;object-fit:contain;vertical-align:middle" />` : '______________________________';
const inkText = (value?: string | null) => value?.startsWith('data:image') ? '(signed)' : '______________________________';

export function signatureBlockHtml(appraiseeName: string, supervisorName: string, signoff?: SignatureRecord | null) {
  const comment = signoff?.supervisorComment ? `<br>${escapeHtml(signoff.supervisorComment)}` : '';
  return `<div><p>Appraisee: ${escapeHtml(appraiseeName)}<br>Signature: ${inkHtml(signoff?.appraiseeSignature)}<br>Date: ${signedDate(signoff?.appraiseeSignedAt)}</p><p>Supervisor: ${escapeHtml(supervisorName)}${comment}<br>Signature: ${inkHtml(signoff?.supervisorSignature)}<br>Date: ${signedDate(signoff?.supervisorSignedAt)}</p></div>`;
}

export function signatureBlockText(appraiseeName: string, supervisorName: string, signoff?: SignatureRecord | null) {
  const lines = [`Appraisee: ${appraiseeName}`, `Signature: ${inkText(signoff?.appraiseeSignature)}`, `Date: ${signedDate(signoff?.appraiseeSignedAt)}`, `Supervisor: ${supervisorName}`];
  if (signoff?.supervisorComment) lines.push(signoff.supervisorComment);
  lines.push(`Signature: ${inkText(signoff?.supervisorSignature)}`, `Date: ${signedDate(signoff?.supervisorSignedAt)}`);
  return lines;
}
