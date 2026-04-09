# Invoice PDF Editor — Design Spec

## Overview

A single-page web application that allows employees to fill out a "Salary Wallet Submission Form" and generate a PDF that matches the company's original template exactly. Users can download the PDF locally or send it directly to a specified email address.

## Users

Employees fill out the form themselves — no authentication required. Open page accessible to anyone with the link.

## Architecture

### Frontend (single page)

- **Framework:** Next.js App Router
- **Styling:** Tailwind CSS
- **Layout:** Side-by-side — form on the left, live PDF preview on the right
- **Responsive:** On mobile — form stacked on top, preview below

### PDF Generation (client-side)

- **Library:** `pdf-lib`
- **Approach:** Load original PDF as template from `/public/invoice-template.pdf`, overlay text and signature at exact coordinates
- **Signature:** Drawn on canvas via `react-signature-canvas`, exported as PNG, embedded into PDF
- **Output:** `Uint8Array` → Blob for download, base64 for email sending

### Email Sending (API route)

- **Route:** `POST /api/send-email`
- **Service:** Resend (free tier, simple API, Vercel-friendly)
- **Payload:** `{ email: string, pdf: string (base64), name: string, month: string }`
- **Attachment:** PDF file named `invoice-{name}-{month}.pdf`

## Form Fields

All fields map to the original PDF template:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| Full Name | text input | yes | |
| Year and Month | text input | yes | |
| Salary Amount | text input | yes | |
| Monthly Wage | text input | yes | |
| Additional Expenses 1-4 | 4 text inputs | no | 4 separate lines as in original |
| USDC ERC-20 Wallet Address | text input | yes (at least one wallet) | Ethereum network |
| USDT TRC-20 Wallet Address | text input | yes (at least one wallet) | Tron network |
| Signature | canvas drawing | yes | Draw with mouse/finger |
| Date | text input / date picker | yes | Auto-filled with current date |

Validation: email format for send, required fields filled, at least one wallet address provided.

## Data Flow

1. User fills form fields → React state updates
2. On each change (debounced ~300ms), `generate-pdf.ts` regenerates PDF in memory via pdf-lib
3. PDF rendered in right panel as live preview
4. **Download:** Blob → `URL.createObjectURL` → browser download as `invoice-{name}-{month}.pdf`
5. **Send Email:** PDF → base64 → `POST /api/send-email` → Resend sends email with PDF attachment

## UX Details

- "Send Email" button opens a small popup/modal with email input + confirm button
- Toast notifications for success/error on email send
- "Clear" button on signature canvas to reset
- Live preview updates as user types (debounced)

## File Structure

```
app/
  page.tsx                  — main page
  layout.tsx                — root layout
  api/send-email/
    route.ts                — email sending API route
components/
  InvoiceForm.tsx           — form with all fields
  SignaturePad.tsx           — canvas for signature drawing
  PdfPreview.tsx            — live PDF preview panel
lib/
  generate-pdf.ts           — PDF generation logic (pdf-lib)
public/
  invoice-template.pdf      — original PDF template
```

## Dependencies

- `next` — framework
- `pdf-lib` — client-side PDF generation
- `resend` — email sending API
- `tailwindcss` — styling
- `react-signature-canvas` — signature canvas wrapper

## Deployment

- **Platform:** Vercel
- **Env variables:** `RESEND_API_KEY`
- **Build:** `next build`
- **PDF template:** committed to `/public/invoice-template.pdf`
