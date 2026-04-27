"use client";

import React from "react";
import type { InvoiceFormData } from "@/lib/types";
import SignaturePad from "./SignaturePad";

interface InvoiceFormProps {
  data: InvoiceFormData;
  onChange: (data: InvoiceFormData) => void;
  onSignatureChange: (dataUrl: string | null) => void;
  onDownload: () => void;
  onShare: () => void;
  onClear: () => void;
  signatureKey: number;
}

export default function InvoiceForm({
  data,
  onChange,
  onSignatureChange,
  onDownload,
  onShare,
  onClear,
  signatureKey,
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
      <SignaturePad key={signatureKey} onChange={onSignatureChange} />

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
          onClick={onShare}
          className="flex-1 bg-green-600 text-white rounded-md py-2.5 text-sm font-medium hover:bg-green-700 transition-colors"
        >
          Share
        </button>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="w-full border border-gray-300 text-gray-700 rounded-md py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
      >
        Clear All Fields
      </button>
    </div>
  );
}
