"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import type { InvoiceFormData } from "@/lib/types";
import { generatePdf } from "@/lib/generate-pdf";
import InvoiceForm from "@/components/InvoiceForm";
import PdfPreview from "@/components/PdfPreview";

const STORAGE_KEY = "evo-invoice:form-v1";
const SIGNATURE_KEY = "evo-invoice:signature-v1";

const createInitialData = (): InvoiceFormData => {
  const now = new Date();
  return {
    fullName: "",
    yearMonth: `${now.getFullYear()} / ${now.toLocaleString("en-US", { month: "long" })}`,
    salaryAmount: "",
    monthlyWage: "",
    expenses: ["", "", "", ""],
    usdcAddress: "",
    usdtAddress: "",
    date: now.toISOString().split("T")[0],
  };
};

export default function Home() {
  const [formData, setFormData] = useState<InvoiceFormData>(createInitialData);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [signatureKey, setSignatureKey] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

  // Load persisted state on mount
  useEffect(() => {
    try {
      const savedForm = localStorage.getItem(STORAGE_KEY);
      if (savedForm) {
        const parsed = JSON.parse(savedForm) as Partial<InvoiceFormData>;
        setFormData((prev) => ({ ...prev, ...parsed }));
      }
      const savedSig = localStorage.getItem(SIGNATURE_KEY);
      if (savedSig) setSignatureDataUrl(savedSig);
    } catch (err) {
      console.error("Failed to load saved data:", err);
    }
    setHydrated(true);
  }, []);

  // Persist form data
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
    } catch (err) {
      console.error("Failed to save form:", err);
    }
  }, [formData, hydrated]);

  // Persist signature
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (signatureDataUrl) {
        localStorage.setItem(SIGNATURE_KEY, signatureDataUrl);
      } else {
        localStorage.removeItem(SIGNATURE_KEY);
      }
    } catch (err) {
      console.error("Failed to save signature:", err);
    }
  }, [signatureDataUrl, hydrated]);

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

  const buildFileName = useCallback(() => {
    const name = formData.fullName.replace(/\s+/g, "-") || "invoice";
    const month = formData.yearMonth.replace(/[\s/]+/g, "-") || "unknown";
    return `invoice-${name}-${month}.pdf`;
  }, [formData.fullName, formData.yearMonth]);

  const handleDownload = useCallback(() => {
    if (!pdfBytes) return;
    const blob = new Blob([pdfBytes as unknown as BlobPart], {
      type: "application/pdf",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = buildFileName();
    a.click();
    URL.revokeObjectURL(url);
  }, [pdfBytes, buildFileName]);

  const handleShare = useCallback(async () => {
    if (!pdfBytes) return;
    const fileName = buildFileName();
    const file = new File(
      [pdfBytes as unknown as BlobPart],
      fileName,
      { type: "application/pdf" }
    );

    const canShareFile =
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] });

    if (canShareFile) {
      try {
        await navigator.share({
          files: [file],
          title: "Salary Wallet Submission Form",
          text: "Please find the attached salary wallet submission form.",
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        console.error("Share failed:", err);
      }
    }

    handleDownload();
    alert(
      "Sharing isn't supported in this browser. The PDF has been downloaded — please attach it to your email manually."
    );
  }, [pdfBytes, buildFileName, handleDownload]);

  const handleClear = useCallback(() => {
    if (!confirm("Clear all fields? This cannot be undone.")) return;
    setFormData(createInitialData());
    setSignatureDataUrl(null);
    setSignatureKey((k) => k + 1);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(SIGNATURE_KEY);
    } catch (err) {
      console.error("Failed to clear storage:", err);
    }
  }, []);

  return (
    <div className="flex flex-col md:flex-row h-screen">
      {/* Left: Form */}
      <div className="w-full md:w-1/2 lg:w-2/5 border-r border-gray-200 bg-white overflow-y-auto">
        <InvoiceForm
          data={formData}
          onChange={setFormData}
          onSignatureChange={setSignatureDataUrl}
          onDownload={handleDownload}
          onShare={handleShare}
          onClear={handleClear}
          signatureKey={signatureKey}
        />
      </div>

      {/* Right: PDF Preview */}
      <div className="w-full md:w-1/2 lg:w-3/5 bg-gray-50">
        <PdfPreview pdfBytes={pdfBytes} />
      </div>
    </div>
  );
}
