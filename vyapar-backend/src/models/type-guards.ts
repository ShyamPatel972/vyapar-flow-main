// Type guards and validation utilities for runtime type checking

import { 
  Client, 
  StockItem, 
  Bill, 
  BillLineItem, 
  Payment, 
  StockMovement,
  ClientType,
  BillStatus,
  PaymentMode,
  StockMovementType
} from './entities';

// Enum type guards
export function isClientType(value: any): value is ClientType {
  return typeof value === 'string' && ['Retail', 'Wholesale', 'Other'].includes(value);
}

export function isBillStatus(value: any): value is BillStatus {
  return typeof value === 'string' && ['Paid', 'Partially Paid', 'Unpaid'].includes(value);
}

export function isPaymentMode(value: any): value is PaymentMode {
  return typeof value === 'string' && ['Cash', 'UPI'].includes(value);
}

export function isStockMovementType(value: any): value is StockMovementType {
  return typeof value === 'string' && ['Sale', 'Purchase', 'Adjustment'].includes(value);
}

// Entity type guards
export function isClient(obj: any): obj is Client {
  return (
    obj &&
    typeof obj === 'object' &&
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.phone === 'string' &&
    isClientType(obj.clientType) &&
    (obj.email === undefined || typeof obj.email === 'string') &&
    (obj.address === undefined || typeof obj.address === 'string') &&
    (obj.gstNumber === undefined || typeof obj.gstNumber === 'string') &&
    (obj.creditLimit === undefined || typeof obj.creditLimit === 'number') &&
    obj.createdAt instanceof Date &&
    obj.updatedAt instanceof Date
  );
}

export function isStockItem(obj: any): obj is StockItem {
  return (
    obj &&
    typeof obj === 'object' &&
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.sku === 'string' &&
    typeof obj.quantity === 'number' &&
    typeof obj.costPrice === 'number' &&
    typeof obj.sellingPrice === 'number' &&
    typeof obj.minStockLevel === 'number' &&
    typeof obj.unit === 'string' &&
    (obj.category === undefined || typeof obj.category === 'string') &&
    (obj.description === undefined || typeof obj.description === 'string') &&
    obj.createdAt instanceof Date &&
    obj.updatedAt instanceof Date
  );
}

export function isBill(obj: any): obj is Bill {
  return (
    obj &&
    typeof obj === 'object' &&
    typeof obj.id === 'string' &&
    typeof obj.billNumber === 'string' &&
    typeof obj.clientId === 'string' &&
    obj.date instanceof Date &&
    typeof obj.totalAmount === 'number' &&
    typeof obj.totalPaid === 'number' &&
    isBillStatus(obj.status) &&
    obj.createdAt instanceof Date &&
    obj.updatedAt instanceof Date
  );
}

export function isBillLineItem(obj: any): obj is BillLineItem {
  return (
    obj &&
    typeof obj === 'object' &&
    typeof obj.id === 'string' &&
    typeof obj.billId === 'string' &&
    typeof obj.stockItemId === 'string' &&
    typeof obj.itemName === 'string' &&
    typeof obj.quantity === 'number' &&
    typeof obj.pricePerUnit === 'number' &&
    typeof obj.totalPrice === 'number'
  );
}

export function isPayment(obj: any): obj is Payment {
  return (
    obj &&
    typeof obj === 'object' &&
    typeof obj.id === 'string' &&
    typeof obj.billId === 'string' &&
    typeof obj.amount === 'number' &&
    obj.date instanceof Date &&
    isPaymentMode(obj.mode) &&
    (obj.reference === undefined || typeof obj.reference === 'string') &&
    (obj.notes === undefined || typeof obj.notes === 'string') &&
    obj.createdAt instanceof Date
  );
}

export function isStockMovement(obj: any): obj is StockMovement {
  return (
    obj &&
    typeof obj === 'object' &&
    typeof obj.id === 'string' &&
    typeof obj.stockItemId === 'string' &&
    isStockMovementType(obj.type) &&
    typeof obj.quantity === 'number' &&
    (obj.reference === undefined || typeof obj.reference === 'string') &&
    (obj.notes === undefined || typeof obj.notes === 'string') &&
    obj.date instanceof Date &&
    obj.createdAt instanceof Date
  );
}

// Utility functions for validation
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email) && !email.includes('..');
}

export function isValidPhone(phone: string): boolean {
  // Indian phone number validation (10 digits)
  const phoneRegex = /^[6-9]\d{9}$/;
  return phoneRegex.test(phone);
}

export function isValidGSTNumber(gstNumber: string): boolean {
  // GST number format: 15 characters (2 state code + 10 PAN + 1 entity + 1 Z + 1 checksum)
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return gstRegex.test(gstNumber);
}

export function isValidSKU(sku: string): boolean {
  // SKU should be alphanumeric with optional hyphens/underscores, 3-20 characters
  const skuRegex = /^[A-Za-z0-9_-]{3,20}$/;
  return skuRegex.test(sku);
}

export function isPositiveNumber(value: number): boolean {
  return typeof value === 'number' && value > 0 && !isNaN(value);
}

export function isNonNegativeNumber(value: number): boolean {
  return typeof value === 'number' && value >= 0 && !isNaN(value);
}

export function isValidDate(date: Date): boolean {
  return date instanceof Date && !isNaN(date.getTime());
}

export function isValidDateString(dateString: string): boolean {
  const date = new Date(dateString);
  return isValidDate(date);
}

// Array type guards
export function isClientArray(arr: any): arr is Client[] {
  return Array.isArray(arr) && arr.every(isClient);
}

export function isStockItemArray(arr: any): arr is StockItem[] {
  return Array.isArray(arr) && arr.every(isStockItem);
}

export function isBillArray(arr: any): arr is Bill[] {
  return Array.isArray(arr) && arr.every(isBill);
}

export function isBillLineItemArray(arr: any): arr is BillLineItem[] {
  return Array.isArray(arr) && arr.every(isBillLineItem);
}

export function isPaymentArray(arr: any): arr is Payment[] {
  return Array.isArray(arr) && arr.every(isPayment);
}

export function isStockMovementArray(arr: any): arr is StockMovement[] {
  return Array.isArray(arr) && arr.every(isStockMovement);
}