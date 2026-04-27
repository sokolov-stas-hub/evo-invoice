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

    const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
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
