# Invoice PDF Editor — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-page Next.js app that fills a salary invoice PDF template and lets users download or email it.

**Architecture:** Client-side PDF generation with pdf-lib overlaying data on the original PDF template. Side-by-side layout (form + live preview). Next.js API route for email sending via Resend.

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS, pdf-lib, react-signature-canvas, Resend

---

## File Structure

```
app/
  layout.tsx                    — root layout with metadata
  page.tsx                      — main page: side-by-side form + preview
  api/send-email/
    route.ts                    — POST endpoint: sends PDF via Resend
components/
  InvoiceForm.tsx               — all form fields + download/send buttons
  SignaturePad.tsx               — canvas wrapper for drawing signatures
  PdfPreview.tsx                — iframe-based live PDF preview
  EmailModal.tsx                — popup for entering recipient email
lib/
  generate-pdf.ts               — pdf-lib logic: load template, overlay data
  types.ts                      — shared InvoiceFormData interface
public/
  invoice-template.pdf          — original PDF template (committed)
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `app/layout.tsx`, `app/page.tsx`, etc. (via create-next-app)
- Create: `public/invoice-template.pdf` (copy from Downloads)
- Modify: `.gitignore` (ensure `.superpowers/` stays)

- [ ] **Step 1: Initialize Next.js project**

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias="@/*" --use-npm
```

Accept overwriting `.gitignore` — we'll fix it next.

- [ ] **Step 2: Re-add .superpowers/ to .gitignore**

Append to `.gitignore`:

```
# Brainstorm sessions
.superpowers/
```

- [ ] **Step 3: Install dependencies**

```bash
npm install pdf-lib react-signature-canvas resend
npm install -D @types/react-signature-canvas
```

- [ ] **Step 4: Copy PDF template**

```bash
cp "/Users/stas/Downloads/invoice (empty).pdf" public/invoice-template.pdf
```

- [ ] **Step 5: Verify dev server starts**

```bash
npm run dev
```

Open `http://localhost:3000` — should show the default Next.js page.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with dependencies"
```

---

### Task 2: Types & PDF Generation Core

**Files:**
- Create: `lib/types.ts`
- Create: `lib/generate-pdf.ts`

- [ ] **Step 1: Create shared types**

Create `lib/types.ts`:

```typescript
export interface InvoiceFormData {
  fullName: string;
  yearMonth: string;
  salaryAmount: string;
  monthlyWage: string;
  expenses: [string, string, string, string];
  usdcAddress: string;
  usdtAddress: string;
  date: string;
}
```

- [ ] **Step 2: Create PDF generation module**

Create `lib/generate-pdf.ts`:

```typescript
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { InvoiceFormData } from "./types";

const FONT_SIZE = 11;
const TEXT_COLOR = rgb(0, 0, 0);

// Coordinates (x, y) in PDF points — (0,0) is bottom-left.
// These are estimates and will need fine-tuning against the template.
const FIELDS = {
  fullName:    { x: 130, y: 657 },
  yearMonth:   { x: 155, y: 600 },
  salaryAmount:{ x: 148, y: 542 },
  monthlyWage: { x: 140, y: 484 },
  expense1:    { x: 72,  y: 400 },
  expense2:    { x: 72,  y: 378 },
  expense3:    { x: 72,  y: 356 },
  expense4:    { x: 72,  y: 334 },
  usdcAddress: { x: 72,  y: 267 },
  usdtAddress: { x: 72,  y: 210 },
  signature:   { x: 135, y: 68, width: 180, height: 45 },
  date:        { x: 75,  y: 810 },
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

  // Page 1 fields
  drawText(page1, data.fullName, FIELDS.fullName);
  drawText(page1, data.yearMonth, FIELDS.yearMonth);
  drawText(page1, data.salaryAmount, FIELDS.salaryAmount);
  drawText(page1, data.monthlyWage, FIELDS.monthlyWage);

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
```

- [ ] **Step 3: Verify module compiles**

```bash
npx tsc --noEmit lib/generate-pdf.ts lib/types.ts
```

No errors expected.

- [ ] **Step 4: Commit**

```bash
git add lib/types.ts lib/generate-pdf.ts
git commit -m "feat: add PDF generation with pdf-lib template overlay"
```

---

### Task 3: Signature Pad Component

**Files:**
- Create: `components/SignaturePad.tsx`

- [ ] **Step 1: Create SignaturePad component**

Create `components/SignaturePad.tsx`:

```tsx
"use client";

import React, { useRef, useCallback } from "react";
import SignatureCanvas from "react-signature-canvas";

interface SignaturePadProps {
  onChange: (dataUrl: string | null) => void;
}

export default function SignaturePad({ onChange }: SignaturePadProps) {
  const sigRef = useRef<SignatureCanvas>(null);

  const handleEnd = useCallback(() => {
    if (sigRef.current && !sigRef.current.isEmpty()) {
      onChange(sigRef.current.toDataURL("image/png"));
    }
  }, [onChange]);

  const handleClear = useCallback(() => {
    sigRef.current?.clear();
    onChange(null);
  }, [onChange]);

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Signature
      </label>
      <div className="border border-gray-300 rounded-md bg-white">
        <SignatureCanvas
          ref={sigRef}
          canvasProps={{
            className: "w-full h-24 cursor-crosshair",
          }}
          onEnd={handleEnd}
          penColor="black"
          backgroundColor="rgba(0,0,0,0)"
        />
      </div>
      <button
        type="button"
        onClick={handleClear}
        className="mt-1 text-sm text-gray-500 hover:text-gray-700 underline"
      >
        Clear signature
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/SignaturePad.tsx
git commit -m "feat: add signature pad canvas component"
```

---

### Task 4: Invoice Form Component

**Files:**
- Create: `components/InvoiceForm.tsx`

- [ ] **Step 1: Create InvoiceForm component**

Create `components/InvoiceForm.tsx`:

```tsx
"use client";

import React from "react";
import type { InvoiceFormData } from "@/lib/types";
import SignaturePad from "./SignaturePad";

interface InvoiceFormProps {
  data: InvoiceFormData;
  onChange: (data: InvoiceFormData) => void;
  onSignatureChange: (dataUrl: string | null) => void;
  onDownload: () => void;
  onSendEmail: () => void;
}

export default function InvoiceForm({
  data,
  onChange,
  onSignatureChange,
  onDownload,
  onSendEmail,
}: InvoiceFormProps) {
  const update = (field: keyof InvoiceFormData, value: string) => {
    onChange({ ...data, [field]: value });
  };

  const updateExpense = (index: number, value: string) => {
    const expenses = [...data.expenses] as [string, string, string, string];
    expenses[index] = value;
    onChange({ ...data, expenses });
  };

  return (
    <div className="space-y-4 p-6 overflow-y-auto h-full">
      <h2 className="text-lg font-semibold text-gray-800">
        Salary Wallet Submission Form
      </h2>

      {/* Full Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Full Name
        </label>
        <input
          type="text"
          value={data.fullName}
          onChange={(e) => update("fullName", e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="John Doe"
        />
      </div>

      {/* Year and Month */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Year and Month
        </label>
        <input
          type="text"
          value={data.yearMonth}
          onChange={(e) => update("yearMonth", e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="2026 / April"
        />
      </div>

      {/* Salary Amount */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Salary Amount
        </label>
        <input
          type="text"
          value={data.salaryAmount}
          onChange={(e) => update("salaryAmount", e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="$5,000"
        />
      </div>

      {/* Monthly Wage */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Monthly Wage
        </label>
        <input
          type="text"
          value={data.monthlyWage}
          onChange={(e) => update("monthlyWage", e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="$4,500"
        />
      </div>

      {/* Additional Expenses */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Additional Expenses (Detail)
        </label>
        {data.expenses.map((expense, i) => (
          <input
            key={i}
            type="text"
            value={expense}
            onChange={(e) => updateExpense(i, e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={`Expense line ${i + 1}`}
          />
        ))}
      </div>

      {/* USDC Address */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          USDC ERC-20 Wallet Address (Ethereum)
        </label>
        <input
          type="text"
          value={data.usdcAddress}
          onChange={(e) => update("usdcAddress", e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="0x..."
        />
      </div>

      {/* USDT Address */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          USDT TRC-20 Wallet Address (Tron)
        </label>
        <input
          type="text"
          value={data.usdtAddress}
          onChange={(e) => update("usdtAddress", e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="T..."
        />
      </div>

      {/* Signature */}
      <SignaturePad onChange={onSignatureChange} />

      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Date
        </label>
        <input
          type="date"
          value={data.date}
          onChange={(e) => update("date", e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onDownload}
          className="flex-1 bg-blue-600 text-white rounded-md py-2.5 text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          Download PDF
        </button>
        <button
          type="button"
          onClick={onSendEmail}
          className="flex-1 bg-green-600 text-white rounded-md py-2.5 text-sm font-medium hover:bg-green-700 transition-colors"
        >
          Send via Email
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/InvoiceForm.tsx
git commit -m "feat: add invoice form component with all fields"
```

---

### Task 5: PDF Preview Component

**Files:**
- Create: `components/PdfPreview.tsx`

- [ ] **Step 1: Create PdfPreview component**

Create `components/PdfPreview.tsx`:

```tsx
"use client";

import React, { useEffect, useState } from "react";

interface PdfPreviewProps {
  pdfBytes: Uint8Array | null;
}

export default function PdfPreview({ pdfBytes }: PdfPreviewProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!pdfBytes) {
      setUrl(null);
      return;
    }

    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const blobUrl = URL.createObjectURL(blob);
    setUrl(blobUrl);

    return () => URL.revokeObjectURL(blobUrl);
  }, [pdfBytes]);

  if (!url) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50 text-gray-400 text-sm">
        Fill in the form to see a live preview
      </div>
    );
  }

  return (
    <iframe
      src={url}
      className="w-full h-full border-0"
      title="PDF Preview"
    />
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/PdfPreview.tsx
git commit -m "feat: add PDF preview component with iframe rendering"
```

---

### Task 6: Main Page — Wire Everything Together

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Update layout.tsx**

Replace `app/layout.tsx` contents:

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Invoice Editor",
  description: "Salary Wallet Submission Form Editor",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-100 min-h-screen">{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Replace app/page.tsx with main page**

Replace `app/page.tsx` contents:

```tsx
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import type { InvoiceFormData } from "@/lib/types";
import { generatePdf } from "@/lib/generate-pdf";
import InvoiceForm from "@/components/InvoiceForm";
import PdfPreview from "@/components/PdfPreview";
import EmailModal from "@/components/EmailModal";

const INITIAL_DATA: InvoiceFormData = {
  fullName: "",
  yearMonth: "",
  salaryAmount: "",
  monthlyWage: "",
  expenses: ["", "", "", ""],
  usdcAddress: "",
  usdtAddress: "",
  date: new Date().toISOString().split("T")[0],
};

export default function Home() {
  const [formData, setFormData] = useState<InvoiceFormData>(INITIAL_DATA);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

  // Debounced PDF generation
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const bytes = await generatePdf(formData, signatureDataUrl);
        setPdfBytes(bytes);
      } catch (err) {
        console.error("PDF generation failed:", err);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [formData, signatureDataUrl]);

  const handleDownload = useCallback(() => {
    if (!pdfBytes) return;
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const name = formData.fullName.replace(/\s+/g, "-") || "invoice";
    const month = formData.yearMonth.replace(/[\s/]+/g, "-") || "unknown";
    a.href = url;
    a.download = `invoice-${name}-${month}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }, [pdfBytes, formData.fullName, formData.yearMonth]);

  return (
    <div className="flex flex-col md:flex-row h-screen">
      {/* Left: Form */}
      <div className="w-full md:w-1/2 lg:w-2/5 border-r border-gray-200 bg-white overflow-y-auto">
        <InvoiceForm
          data={formData}
          onChange={setFormData}
          onSignatureChange={setSignatureDataUrl}
          onDownload={handleDownload}
          onSendEmail={() => setShowEmailModal(true)}
        />
      </div>

      {/* Right: PDF Preview */}
      <div className="w-full md:w-1/2 lg:w-3/5 bg-gray-50">
        <PdfPreview pdfBytes={pdfBytes} />
      </div>

      {/* Email Modal */}
      {showEmailModal && (
        <EmailModal
          pdfBytes={pdfBytes}
          fileName={`invoice-${formData.fullName.replace(/\s+/g, "-") || "invoice"}-${formData.yearMonth.replace(/[\s/]+/g, "-") || "unknown"}.pdf`}
          onClose={() => setShowEmailModal(false)}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify dev server loads the page**

```bash
npm run dev
```

Open `http://localhost:3000` — page should render with the form on the left and preview placeholder on the right. PDF preview populates as you type (after EmailModal component is created in Task 8).

Note: The page will have a build error until EmailModal is created. To test before Task 8, temporarily comment out the EmailModal import and usage. Or proceed to Task 7 and 8 first.

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx app/layout.tsx
git commit -m "feat: assemble main page with side-by-side layout"
```

---

### Task 7: Email API Route

**Files:**
- Create: `app/api/send-email/route.ts`

- [ ] **Step 1: Create the API route**

Create `app/api/send-email/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  try {
    const { email, pdf, fileName } = await request.json();

    if (!email || !pdf || !fileName) {
      return NextResponse.json(
        { error: "Missing required fields: email, pdf, fileName" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    const { error } = await resend.emails.send({
      from: "Invoice Editor <onboarding@resend.dev>",
      to: email,
      subject: "Salary Wallet Submission Form",
      text: `Please find the attached salary wallet submission form.\n\nFile: ${fileName}`,
      attachments: [
        {
          filename: fileName,
          content: Buffer.from(pdf, "base64"),
        },
      ],
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to send email" },
      { status: 500 }
    );
  }
}
```

Note: `onboarding@resend.dev` works on Resend free tier. For production, add a custom domain in the Resend dashboard and update the `from` address.

- [ ] **Step 2: Add RESEND_API_KEY to .env.local**

Create `.env.local`:

```
RESEND_API_KEY=re_your_api_key_here
```

Get the key from https://resend.com/api-keys

- [ ] **Step 3: Commit (without .env.local)**

```bash
git add app/api/send-email/route.ts
git commit -m "feat: add email sending API route with Resend"
```

---

### Task 8: Email Modal Component

**Files:**
- Create: `components/EmailModal.tsx`

- [ ] **Step 1: Create EmailModal component**

Create `components/EmailModal.tsx`:

```tsx
"use client";

import React, { useState } from "react";

interface EmailModalProps {
  pdfBytes: Uint8Array | null;
  fileName: string;
  onClose: () => void;
}

export default function EmailModal({
  pdfBytes,
  fileName,
  onClose,
}: EmailModalProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");

  const handleSend = async () => {
    if (!pdfBytes) return;
    if (!email) {
      setErrorMsg("Please enter an email address");
      setStatus("error");
      return;
    }

    setStatus("sending");
    setErrorMsg("");

    try {
      // Convert Uint8Array to base64
      const binary = Array.from(pdfBytes)
        .map((b) => String.fromCharCode(b))
        .join("");
      const pdf = btoa(binary);

      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, pdf, fileName }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send");
      }

      setStatus("sent");
      setTimeout(onClose, 1500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to send email");
      setStatus("error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Send Invoice via Email
        </h3>

        {status === "sent" ? (
          <div className="text-green-600 text-sm font-medium py-4 text-center">
            Email sent successfully!
          </div>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="recipient@example.com"
                autoFocus
              />
            </div>

            {status === "error" && errorMsg && (
              <p className="text-red-500 text-sm mb-3">{errorMsg}</p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 border border-gray-300 text-gray-700 rounded-md py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={status === "sending"}
                className="flex-1 bg-green-600 text-white rounded-md py-2 text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {status === "sending" ? "Sending..." : "Send"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify full flow in browser**

```bash
npm run dev
```

Open `http://localhost:3000`:
1. Fill in form fields — PDF preview should update live
2. Draw a signature — should appear in preview
3. Click "Download PDF" — should download the file
4. Click "Send via Email" — modal should open

- [ ] **Step 3: Commit**

```bash
git add components/EmailModal.tsx
git commit -m "feat: add email modal for sending invoices"
```

---

### Task 9: Coordinate Calibration & Final Polish

**Files:**
- Modify: `lib/generate-pdf.ts` (fine-tune FIELDS coordinates)
- Modify: `app/page.tsx` (minor polish if needed)

- [ ] **Step 1: Calibrate PDF field coordinates**

Open the app, fill in all fields with test data, download the PDF, and compare with the original template. Adjust the `FIELDS` object coordinates in `lib/generate-pdf.ts` until text aligns correctly with the original form labels.

Key things to check:
- Text aligns horizontally with each label's colon
- Expense lines sit on the underlines
- Wallet addresses are positioned below their labels
- Signature fits in the signature area
- Date on page 2 aligns with the "Date:" label

Iterate: change coordinates → save → check preview → repeat.

- [ ] **Step 2: Test all features end-to-end**

1. Fill all fields → verify live preview updates
2. Draw signature → verify it appears in preview
3. Clear signature → verify it disappears
4. Download PDF → open in a PDF reader, verify layout
5. Send email (with valid Resend API key) → verify email arrives with attachment
6. Test on narrow viewport → verify form stacks above preview

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: calibrate PDF coordinates and final polish"
```

---

## Post-Implementation Notes

- **Resend free tier** sends from `onboarding@resend.dev`. Add a custom domain in Resend dashboard for production use.
- **RESEND_API_KEY** must be set in Vercel project environment variables for deployment.
- **PDF coordinates** in `lib/generate-pdf.ts` FIELDS object are the main tuning point — adjust as needed for pixel-perfect alignment.
