export type TrainingFileInspection = {
  exists: boolean;
  declaredMime: string | null;
  detectedMime: string | null;
  validCertificate: boolean;
  validReport: boolean;
  bytes: Uint8Array | null;
};

export function inspectTrainingFile(value: string | null | undefined): TrainingFileInspection {
  if (!value) return { exists: false, declaredMime: null, detectedMime: null, validCertificate: false, validReport: false, bytes: null };
  const match = value.match(/^data:([^;,]+);base64,([A-Za-z0-9+/=\r\n]+)$/i);
  if (!match) return { exists: true, declaredMime: null, detectedMime: null, validCertificate: false, validReport: false, bytes: null };

  const bytes = Uint8Array.from(Buffer.from(match[2].replace(/\s/g, ''), 'base64'));
  if (!bytes.byteLength) return { exists: true, declaredMime: match[1].toLowerCase(), detectedMime: null, validCertificate: false, validReport: false, bytes };
  const prefix = Buffer.from(bytes).toString('latin1', 0, Math.min(bytes.byteLength, 1024));
  const detectedMime = prefix.includes('%PDF-') ? 'application/pdf'
    : bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 ? 'image/png'
    : bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? 'image/jpeg'
    : null;
  const declaredMime = match[1].toLowerCase();
  return {
    exists: true,
    declaredMime,
    detectedMime,
    validCertificate: detectedMime === 'application/pdf' || detectedMime === 'image/png' || detectedMime === 'image/jpeg',
    validReport: detectedMime !== null || declaredMime !== 'application/pdf',
    bytes,
  };
}
