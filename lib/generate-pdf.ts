import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { InvoiceFormData } from "./types";

const FONT_SIZE = 11;
const TEXT_COLOR = rgb(0, 0, 0);

// Coordinates (x, y) in PDF points — (0,0) is bottom-left.
// These are estimates and will need fine-tuning against the template.
const FIELDS = {
  fullName:    { x: 95, y: 637.5 },
  yearMonth:   { x: 125, y: 587.5 },
  salaryAmount:{ x: 138, y: 537.5 },
  monthlyWage: { x: 130, y: 492.5 },
  expense1:    { x: 40,  y: 423 },
  expense2:    { x: 40,  y: 398 },
  expense3:    { x: 40,  y: 374 },
  expense4:    { x: 40,  y: 348 },
  usdcAddress: { x: 37,  y: 275 },
  usdtAddress: { x: 37,  y: 220 },
  signature:   { x: 95, y: 55, width: 180, height: 45 },
  date:        { x: 85,  y: 755 },
} as const;

export async function generatePdf(
  data: InvoiceFormData,
  signatureDataUrl: string | null
): Promise<Uint8Array> {
  const templateUrl = "/invoice-template.pdf";
  const templateBytes = await fetch(templateUrl).then((r) => r.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pages = pdfDoc.getPages();
  const page1 = pages[0];
  const page2 = pages.length > 1 ? pages[1] : page1;

  const drawText = (
    page: typeof page1,
    text: string,
    pos: { x: number; y: number }
  ) => {
    page.drawText(text, {
      x: pos.x,
      y: pos.y,
      size: FONT_SIZE,
      font,
      color: TEXT_COLOR,
    });
  };

  const withDollar = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return trimmed.includes("$") ? trimmed : `$${trimmed}`;
  };

  // Page 1 fields
  drawText(page1, data.fullName, FIELDS.fullName);
  drawText(page1, data.yearMonth, FIELDS.yearMonth);
  drawText(page1, withDollar(data.salaryAmount), FIELDS.salaryAmount);
  drawText(page1, withDollar(data.monthlyWage), FIELDS.monthlyWage);

  data.expenses.forEach((expense, i) => {
    const key = `expense${i + 1}` as keyof typeof FIELDS;
    drawText(page1, expense, FIELDS[key] as { x: number; y: number });
  });

  drawText(page1, data.usdcAddress, FIELDS.usdcAddress);
  drawText(page1, data.usdtAddress, FIELDS.usdtAddress);

  // Signature image
  if (signatureDataUrl) {
    const sigBytes = Uint8Array.from(
      atob(signatureDataUrl.split(",")[1]),
      (c) => c.charCodeAt(0)
    );
    const sigImage = await pdfDoc.embedPng(sigBytes);
    const { x, y, width, height } = FIELDS.signature;
    page1.drawImage(sigImage, { x, y, width, height });
  }

  // Page 2: date
  drawText(page2, data.date, FIELDS.date);

  return pdfDoc.save();
}
