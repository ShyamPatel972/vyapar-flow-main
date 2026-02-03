// Core entity interfaces matching database schema

export type ClientType = 'Retail' | 'Wholesale' | 'Other';
export type BillStatus = 'Paid' | 'Partially Paid' | 'Unpaid';
export type PaymentMode = 'Cash' | 'UPI';
export type StockMovementType = 'Sale' | 'Purchase' | 'Adjustment';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType: ClientType;
  creditLimit?: number;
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

export interface Bill {
  id: string;
  billNumber: string;
  clientId: string;
  date: Date;
  totalAmount: number;
  totalPaid: number;
  status: BillStatus;
  createdAt: Date;
  updatedAt: Date;
  // Relations
  client?: Client;
  lineItems?: BillLineItem[];
  payments?: Payment[];
}

export interface BillLineItem {
  id: string;
  billId: string;
  stockItemId: string;
  itemName: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  // Relations
  bill?: Bill;
  stockItem?: StockItem;
}

export interface Payment {
  id: string;
  billId: string;
  amount: number;
  date: Date;
  mode: PaymentMode;
  reference?: string;
  notes?: string;
  createdAt: Date;
  // Relations
  bill?: Bill;
}

export interface StockMovement {
  id: string;
  stockItemId: string;
  type: StockMovementType;
  quantity: number;
  reference?: string;
  notes?: string;
  date: Date;
  createdAt: Date;
  // Relations
  stockItem?: StockItem;
}

// Extended interfaces with calculated fields
export interface ClientWithOutstanding extends Client {
  outstandingAmount: number;
}

export interface StockItemWithStatus extends StockItem {
  isLowStock: boolean;
  inventoryValue: number;
}

export interface BillWithDetails extends Bill {
  client: Client;
  lineItems: BillLineItem[];
  payments: Payment[];
  outstandingAmount: number;
}