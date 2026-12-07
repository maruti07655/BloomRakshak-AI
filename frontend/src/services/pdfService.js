import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * Generates a real downloadable PDF from a styled DOM element rendered using
 * browser-shaped Google Noto fonts so Devanagari, Kannada, Tamil, Telugu, and Latin
 * scripts display cleanly without missing glyph boxes or broken conjuncts.
 */
export async function exportReportElementToPdf(element, filename = 'bloomrakshak-report.pdf') {
  if (!element) throw new Error('Printable report node is missing');

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#FFFFFF',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * usableWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = margin;

  pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight + margin;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
  }

  pdf.save(filename);
}
