
import { PDFDocument, rgb } from 'pdf-lib';
import { EvidenceFlag, UploadedFile } from '../types';

export const generateAnnotatedPdf = async (
  file: UploadedFile, 
  flags: EvidenceFlag[]
): Promise<Uint8Array> => {
  // Load the PDF
  // Note: UploadedFile.base64 is pure base64, pdf-lib needs Uint8Array or base64
  const pdfDoc = await PDFDocument.load(file.base64);
  const pages = pdfDoc.getPages();
  
  // Filter flags for this document
  const docFlags = flags.filter(f => f.docId === file.id || !f.docId); // !docId legacy check

  for (const flag of docFlags) {
    if (!flag.boundingBox || !flag.page) continue;
    
    const pageIndex = flag.page - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;
    
    const page = pages[pageIndex];
    const { width, height } = page.getSize();
    
    // Convert percentage to PDF coordinates
    // PDF coordinates: (0,0) is usually bottom-left, but PDF-lib handles standard orientation
    // However, HTML canvas usually has (0,0) at top-left.
    // We assume the model output is top-left based percentages.
    
    const x = (flag.boundingBox.x / 100) * width;
    const yRaw = (flag.boundingBox.y / 100) * height;
    const w = (flag.boundingBox.width / 100) * width;
    const h = (flag.boundingBox.height / 100) * height;
    
    // In PDF-lib, y is calculated from bottom.
    const y = height - yRaw - h;

    page.drawRectangle({
      x,
      y,
      width: w,
      height: h,
      borderColor: rgb(0.93, 0.2, 0.2), // Red-ish highlight
      borderWidth: 2,
      color: rgb(1, 0.8, 0.8),
      opacity: 0.3,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
};

export const downloadBlob = (data: Uint8Array, filename: string) => {
  const blob = new Blob([data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};
