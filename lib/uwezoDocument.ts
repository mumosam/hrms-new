export const UWEZO_LETTERHEAD = '/branding/uwezo-letterhead.jpg';
export const UWEZO_BETA = '/branding/beta.jpg';
export const UWEZO_VISION = '/branding/kenya-vision-2030.jpg';

export const uwezoBrandCss = `
  .uwezo-letterhead { text-align: center; margin: 0 0 4mm; }
  .uwezo-letterhead img { width: 66.9mm; height: 26.7mm; object-fit: fill; display: inline-block; }
  .uwezo-footer { position: absolute; left: 0; right: 0; bottom: 0; height: 16mm; border-top: 2.25pt solid #000; display: grid; grid-template-columns: 32mm 1fr 26mm; align-items: center; padding: 1.2mm 0 0; background: #fff; }
  .uwezo-footer img { display: block; object-fit: fill; }
  .uwezo-beta { width: 29.8mm; height: 9.9mm; justify-self: start; }
  .uwezo-motto { justify-self: center; font-family: Consolas, 'Courier New', monospace; font-weight: bold; font-style: italic; font-size: 9pt; white-space: nowrap; }
  .uwezo-vision { width: 23.4mm; height: 8mm; justify-self: end; }
`;

export function uwezoLetterheadHtml() {
  return `<div class="uwezo-letterhead"><img src="${UWEZO_LETTERHEAD}" alt="Uwezo Fund Oversight Board letterhead" width="253" height="101"/></div>`;
}

export function uwezoFooterHtml() {
  return `<footer class="uwezo-footer"><img class="uwezo-beta" src="${UWEZO_BETA}" alt="BETA mark" width="113" height="37"/><span class="uwezo-motto">AHADI YETU KAZI KWAKO</span><img class="uwezo-vision" src="${UWEZO_VISION}" alt="Kenya Vision 2030" width="88" height="30"/></footer>`;
}

const asset = (path: string) => `${typeof window === 'undefined' ? '' : window.location.origin}${path}`;

const style = `
  @page { size: A4 portrait; margin: 12mm 12mm 24mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Times New Roman', Times, serif; color: #111; margin: 0; width: 186mm; }
  .page { position: relative; width: 186mm; min-height: 250mm; padding-bottom: 20mm; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #555; padding: 4px; vertical-align: top; font-size: 10px; }
  h2, h3 { text-align: center; }
  img[alt="Signature"] { width: 40mm; height: 8mm; max-width: 40mm; max-height: 8mm; object-fit: contain; }
  ${uwezoBrandCss}
  .uwezo-footer { position: fixed; }
`;

export function wrapUwezoHtml(title: string, body: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${style}</style></head><body><main class="page">${uwezoLetterheadHtml()}${body}${uwezoFooterHtml()}</main></body></html>`;
}

export function downloadWord(title: string, body: string, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([wrapUwezoHtml(title, body)], { type: 'application/msword' }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function downloadExcel(title: string, rows: string[][], filename: string) {
  const banner = [['UWEZO FUND OVERSIGHT BOARD'], ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'], [title], []];
  const footer = [[], ['UWEZO FUND OVERSIGHT BOARD'], ['AHADI YETU KAZI KWAKO']];
  const csv = [...banner, ...rows, ...footer].map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function printDocument(title: string, body: string) {
  const popup = window.open('', '_blank', 'width=1200,height=850');
  if (!popup) return;
  popup.document.write(wrapUwezoHtml(title, body));
  popup.document.close();
  popup.focus();
  popup.print();
}

const readImage = async (src: string) => {
  const response = await fetch(src);
  const blob = await response.blob();
  return await new Promise<string>(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });
};

const imageFormat = (dataUrl: string) => dataUrl.includes('image/png') ? 'PNG' : 'JPEG';

export async function downloadPdf(title: string, body: string, filename: string) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', width: '794px', border: '0' });
  document.body.appendChild(frame);
  try {
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${style} .form-footer{position:static;margin-top:8mm}</style></head><body><main class="page">${body}</main></body></html>`);
    doc.close();
    await Promise.all(Array.from(doc.images).map(image => image.complete ? Promise.resolve() : new Promise<void>(resolve => { image.onload = () => resolve(); image.onerror = () => resolve(); })));
    const html2canvas = (await import('html2canvas')).default;
    const { jsPDF } = await import('jspdf');
    const page = doc.querySelector('.page') as HTMLElement | null;
    if (!page) return;
    const canvas = await html2canvas(page, { scale: 2, backgroundColor: '#ffffff', windowWidth: 794 });
    if (canvas.height < 1) return;
    const [letterheadImage, beta, vision] = await Promise.all([
      readImage(asset(UWEZO_LETTERHEAD)),
      readImage(asset(UWEZO_BETA)),
      readImage(asset(UWEZO_VISION)),
    ]);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfReady = () => pdf.save(filename);
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    const footerHeight = 16;
    const headerHeight = letterheadImage ? 31 : 0;
    const paintFooter = () => {
      pdf.setDrawColor(0);
      pdf.setLineWidth(0.8);
      pdf.line(margin, pageHeight - footerHeight, pageWidth - margin, pageHeight - footerHeight);
      const footerTop = pageHeight - footerHeight + 2.2;
      if (beta) pdf.addImage(beta, imageFormat(beta), margin, footerTop, 29.8, 9.9);
      pdf.setFont('courier', 'bolditalic');
      pdf.setFontSize(9);
      pdf.text('AHADI YETU KAZI KWAKO', pageWidth / 2, footerTop + 6, { align: 'center' });
      if (vision) pdf.addImage(vision, imageFormat(vision), pageWidth - margin - 23.4, footerTop + 1, 23.4, 8);
    };
    const sliceHeight = (mm: number) => Math.max(1, Math.floor(canvas.width * mm / contentWidth));
    let sourceY = 0;
    let pageNumber = 0;
    while (sourceY < canvas.height) {
      if (pageNumber > 0) pdf.addPage();
      const top = margin + (pageNumber === 0 ? headerHeight + 2 : 0);
      const available = pageHeight - footerHeight - top - 2;
      const slice = Math.min(sliceHeight(available), canvas.height - sourceY);
      if (slice < 1) break;
      const piece = document.createElement('canvas');
      piece.width = canvas.width;
      piece.height = slice;
      const context = piece.getContext('2d');
      if (context) context.drawImage(canvas, 0, sourceY, canvas.width, slice, 0, 0, canvas.width, slice);
      const pieceHeight = slice * contentWidth / canvas.width;
      if (pageNumber === 0 && letterheadImage) pdf.addImage(letterheadImage, imageFormat(letterheadImage), (pageWidth - 66.9) / 2, margin, 66.9, 26.7);
      pdf.addImage(piece.toDataURL('image/png'), 'PNG', margin, top, contentWidth, pieceHeight);
      paintFooter();
      sourceY += slice;
      pageNumber += 1;
    }
    pdfReady();
  } finally {
    frame.remove();
  }
}
