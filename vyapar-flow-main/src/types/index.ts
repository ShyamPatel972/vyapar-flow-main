// VyaparFlow Type Definitions

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType: 'Retail' | 'Wholesale' | 'Other';
  creditLimit?: number;
  totalOutstanding: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  category?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BillLineItem {
  id: string;
  stockItemId: string;
  itemName: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
}

export type PaymentMode = 'Cash' | 'UPI';
export type BillStatus = 'Paid' | 'Partially Paid' | 'Unpaid';

export interface Payment {
  id: string;
  amount: number;
  date: Date;
  mode: PaymentMode;
  reference?: string;
  notes?: string;
  createdAt: Date;
}

export interface Bill {
  id: string;
  billNumber: string;
  clientId: string;
  clientName: string;
  date: Date;
  lineItems: BillLineItem[];
  totalAmount: number;
  payments: Payment[];
  totalPaid: number;
  pendingAmount: number;
  status: BillStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockMovement {
  id: string;
  stockItemId: string;
  type: 'Sale' | 'Purchase' | 'Adjustment';
  quantity: number;
  reference?: string;
  notes?: string;
  date: Date;
  createdAt: Date;
}

export interface DashboardMetrics {
  todaySales: number;
  todayCollections: number;
  totalOutstanding: number;
  lowStockCount: number;
  totalInventoryValue: number;
  monthSales: number;
  monthCollections: number;
  totalBills: number;
  totalClients: number;
}
