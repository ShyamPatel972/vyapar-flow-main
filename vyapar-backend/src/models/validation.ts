// Zod validation schemas for API endpoints and business logic

import { z } from 'zod';

// Custom validation helpers
const phoneRegex = /^[6-9]\d{9}$/;
const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const skuRegex = /^[A-Za-z0-9_-]{3,20}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Enum schemas
export const ClientTypeSchema = z.enum(['Retail', 'Wholesale', 'Other'], {
  errorMap: () => ({ message: 'Client type must be Retail, Wholesale, or Other' })
});

export const BillStatusSchema = z.enum(['Paid', 'Partially Paid', 'Unpaid'], {
  errorMap: () => ({ message: 'Bill status must be Paid, Partially Paid, or Unpaid' })
});

export const PaymentModeSchema = z.enum(['Cash', 'UPI'], {
  errorMap: () => ({ message: 'Payment mode must be Cash or UPI' })
});

export const StockMovementTypeSchema = z.enum(['Sale', 'Purchase', 'Adjustment'], {
  errorMap: () => ({ message: 'Stock movement type must be Sale, Purchase, or Adjustment' })
});

// Base validation schemas
export const IdSchema = z.string().min(1, 'ID cannot be empty');

export const PhoneSchema = z.string()
  .regex(phoneRegex, 'Phone number must be a valid 10-digit Indian mobile number starting with 6-9');

export const EmailSchema = z.string()
  .regex(emailRegex, 'Invalid email format')
  .optional();

export const GSTNumberSchema = z.string()
  .regex(gstRegex, 'Invalid GST number format')
  .optional();

export const SKUSchema = z.string()
  .regex(skuRegex, 'SKU must be 3-20 characters long and contain only letters, numbers, hyphens, or underscores');

export const PositiveNumberSchema = z.number()
  .positive('Value must be positive');

export const NonNegativeNumberSchema = z.number()
  .min(0, 'Value cannot be negative');

export const DateStringSchema = z.string()
  .refine((date) => !isNaN(Date.parse(date)), 'Invalid date format');

// Client validation schemas
export const CreateClientSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name cannot exceed 100 characters'),
  phone: PhoneSchema,
  email: EmailSchema,
  address: z.string().max(500, 'Address cannot exceed 500 characters').optional(),
  gstNumber: GSTNumberSchema,
  clientType: ClientTypeSchema,
  creditLimit: PositiveNumberSchema.optional()
}).strict();

export const UpdateClientSchema = z.object({
  name: z.string().min(1, 'Name cannot be empty').max(100, 'Name cannot exceed 100 characters').optional(),
  phone: PhoneSchema.optional(),
  email: EmailSchema,
  address: z.string().max(500, 'Address cannot exceed 500 characters').optional(),
  gstNumber: GSTNumberSchema,
  clientType: ClientTypeSchema.optional(),
  creditLimit: PositiveNumberSchema.optional()
}).strict();

// Stock Item validation schemas
export const CreateStockItemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name cannot exceed 100 characters'),
  quantity: NonNegativeNumberSchema.int('Quantity must be a whole number'),
  price: PositiveNumberSchema,
  category: z.string().max(50, 'Category cannot exceed 50 characters').optional(),
  description: z.string().max(500, 'Description cannot exceed 500 characters').optional()
}).strict();

export const UpdateStockItemSchema = z.object({
  name: z.string().min(1, 'Name cannot be empty').max(100, 'Name cannot exceed 100 characters').optional(),
  quantity: NonNegativeNumberSchema.int('Quantity must be a whole number').optional(),
  price: PositiveNumberSchema.optional(),
  category: z.string().max(50, 'Category cannot exceed 50 characters').optional(),
  description: z.string().max(500, 'Description cannot exceed 500 characters').optional()
}).strict();

// Bill validation schemas
export const CreateBillLineItemSchema = z.object({
  stockItemId: IdSchema,
  quantity: PositiveNumberSchema.int('Quantity must be a positive whole number'),
  pricePerUnit: PositiveNumberSchema
}).strict();

export const CreateBillSchema = z.object({
  billNumber: z.string().min(1, 'Bill number is required').max(50, 'Bill number cannot exceed 50 characters'),
  clientId: IdSchema,
  date: DateStringSchema,
  lineItems: z.array(CreateBillLineItemSchema)
    .min(1, 'At least one line item is required')
    .max(100, 'Cannot exceed 100 line items per bill')
}).strict();

export const UpdateBillSchema = z.object({
  clientId: IdSchema.optional(),
  date: DateStringSchema.optional(),
  status: BillStatusSchema.optional()
}).strict();

// Payment validation schemas
export const CreatePaymentSchema = z.object({
  billId: IdSchema,
  amount: PositiveNumberSchema,
  date: DateStringSchema,
  mode: PaymentModeSchema,
  reference: z.string().max(100, 'Reference cannot exceed 100 characters').optional(),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional()
}).strict();

// Payment request body schema (without billId since it comes from URL params)
export const CreatePaymentRequestSchema = z.object({
  amount: PositiveNumberSchema,
  date: DateStringSchema,
  mode: PaymentModeSchema,
  reference: z.string().max(100, 'Reference cannot exceed 100 characters').optional(),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional()
}).strict();

// Stock Movement validation schemas
export const CreateStockMovementSchema = z.object({
  stockItemId: IdSchema,
  type: StockMovementTypeSchema,
  quantity: z.number().int('Quantity must be a whole number').refine(
    (val) => val !== 0,
    'Quantity cannot be zero'
  ),
  reference: z.string().max(100, 'Reference cannot exceed 100 characters').optional(),
  notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional(),
  date: DateStringSchema
}).strict();

// Filter and Pagination validation schemas
export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce.number().int().min(1, 'Limit must be at least 1').max(100, 'Limit cannot exceed 100').default(10),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc')
}).strict();

export const ClientFiltersSchema = PaginationSchema.extend({
  search: z.string().max(100, 'Search term cannot exceed 100 characters').optional(),
  clientType: ClientTypeSchema.optional(),
  hasOutstanding: z.coerce.boolean().optional()
}).strict();

export const StockFiltersSchema = PaginationSchema.extend({
  search: z.string().max(100, 'Search term cannot exceed 100 characters').optional(),
  category: z.string().max(50, 'Category cannot exceed 50 characters').optional(),
  lowStock: z.coerce.boolean().optional()
}).strict();

export const BillFiltersSchema = PaginationSchema.extend({
  clientId: IdSchema.optional(),
  status: BillStatusSchema.optional(),
  dateFrom: DateStringSchema.optional(),
  dateTo: DateStringSchema.optional()
}).strict().refine(
  (data) => {
    if (data.dateFrom && data.dateTo) {
      return new Date(data.dateFrom) <= new Date(data.dateTo);
    }
    return true;
  },
  {
    message: 'dateFrom must be before or equal to dateTo',
    path: ['dateTo']
  }
);

export const PaymentFiltersSchema = PaginationSchema.extend({
  billId: IdSchema.optional(),
  mode: PaymentModeSchema.optional(),
  dateFrom: DateStringSchema.optional(),
  dateTo: DateStringSchema.optional()
}).strict().refine(
  (data) => {
    if (data.dateFrom && data.dateTo) {
      return new Date(data.dateFrom) <= new Date(data.dateTo);
    }
    return true;
  },
  {
    message: 'dateFrom must be before or equal to dateTo',
    path: ['dateTo']
  }
);

export const StockMovementFiltersSchema = PaginationSchema.extend({
  stockItemId: IdSchema.optional(),
  type: StockMovementTypeSchema.optional(),
  dateFrom: DateStringSchema.optional(),
  dateTo: DateStringSchema.optional()
}).strict().refine(
  (data) => {
    if (data.dateFrom && data.dateTo) {
      return new Date(data.dateFrom) <= new Date(data.dateTo);
    }
    return true;
  },
  {
    message: 'dateFrom must be before or equal to dateTo',
    path: ['dateTo']
  }
);

// Bulk operation schemas
export const BulkDeleteSchema = z.object({
  ids: z.array(IdSchema).min(1, 'At least one ID is required').max(100, 'Cannot delete more than 100 items at once')
}).strict();

// Custom validation functions
export function validateUniqueLineItems(lineItems: { stockItemId: string }[]): boolean {
  const stockItemIds = lineItems.map(item => item.stockItemId);
  return new Set(stockItemIds).size === stockItemIds.length;
}

export function validatePaymentAmount(paymentAmount: number, billOutstanding: number): boolean {
  return paymentAmount <= billOutstanding;
}

export function validateStockQuantity(requestedQuantity: number, availableQuantity: number): boolean {
  return requestedQuantity <= availableQuantity;
}

// Error formatting helper
export function formatZodError(error: z.ZodError): Record<string, string[]> {
  const formattedErrors: Record<string, string[]> = {};
  
  error.errors.forEach((err) => {
    const path = err.path.join('.');
    if (!formattedErrors[path]) {
      formattedErrors[path] = [];
    }
    formattedErrors[path].push(err.message);
  });
  
  return formattedErrors;
}

// Validation helper functions
export function validateCreateClient(data: unknown) {
  return CreateClientSchema.safeParse(data);
}

export function validateUpdateClient(data: unknown) {
  return UpdateClientSchema.safeParse(data);
}

export function validateCreateStockItem(data: unknown) {
  return CreateStockItemSchema.safeParse(data);
}

export function validateUpdateStockItem(data: unknown) {
  return UpdateStockItemSchema.safeParse(data);
}

export function validateCreateBill(data: unknown) {
  return CreateBillSchema.safeParse(data);
}

export function validateUpdateBill(data: unknown) {
  return UpdateBillSchema.safeParse(data);
}

export function validateCreatePayment(data: unknown) {
  return CreatePaymentSchema.safeParse(data);
}

export function validateCreatePaymentRequest(data: unknown) {
  return CreatePaymentRequestSchema.safeParse(data);
}

export function validateCreateStockMovement(data: unknown) {
  return CreateStockMovementSchema.safeParse(data);
}

export function validateClientFilters(data: unknown) {
  return ClientFiltersSchema.safeParse(data);
}

export function validateStockFilters(data: unknown) {
  return StockFiltersSchema.safeParse(data);
}

export function validateBillFilters(data: unknown) {
  return BillFiltersSchema.safeParse(data);
}

export function validatePaymentFilters(data: unknown) {
  return PaymentFiltersSchema.safeParse(data);
}

export function validateStockMovementFilters(data: unknown) {
  return StockMovementFiltersSchema.safeParse(data);
}

export function validateBulkDelete(data: unknown) {
  return BulkDeleteSchema.safeParse(data);
}