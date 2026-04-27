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
