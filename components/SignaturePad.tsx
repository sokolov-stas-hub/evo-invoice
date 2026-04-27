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
