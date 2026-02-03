import { describe, it, expect } from 'vitest';
import {
  CreateClientSchema,
  UpdateClientSchema,
  CreateStockItemSchema,
  UpdateStockItemSchema,
  CreateBillSchema,
  CreateBillLineItemSchema,
  CreatePaymentSchema,
  CreateStockMovementSchema,
  ClientFiltersSchema,
  StockFiltersSchema,
  BillFiltersSchema,
  PaginationSchema,
  validateUniqueLineItems,
  validatePaymentAmount,
  validateStockQuantity,
  formatZodError
} from '../../src/models/validation';
import { z } from 'zod';

describe('Validation Schemas - Client', () => {
  describe('CreateClientSchema', () => {
    it('should validate a valid client creation request', () => {
      const validClient = {
        name: 'John Doe',
        phone: '9876543210',
        email: 'john@example.com',
        address: '123 Main St',
        gstNumber: '27ABCDE1234F1Z5',
        clientType: 'Retail',
        creditLimit: 10000
      };

      const result = CreateClientSchema.safeParse(validClient);
      expect(result.success).toBe(true);
    });

    it('should validate client with only required fields', () => {
      const minimalClient = {
        name: 'John Doe',
        phone: '9876543210',
        clientType: 'Retail'
      };

      const result = CreateClientSchema.safeParse(minimalClient);
      expect(result.success).toBe(true);
    });

    it('should reject client with invalid phone number', () => {
      const invalidClient = {
        name: 'John Doe',
        phone: '1234567890', // invalid - starts with 1
        clientType: 'Retail'
      };

      const result = CreateClientSchema.safeParse(invalidClient);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['phone']);
    });

    it('should reject client with invalid GST number', () => {
      const invalidClient = {
        name: 'John Doe',
        phone: '9876543210',
        gstNumber: 'INVALID-GST',
        clientType: 'Retail'
      };

      const result = CreateClientSchema.safeParse(invalidClient);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['gstNumber']);
    });

    it('should reject client with invalid client type', () => {
      const invalidClient = {
        name: 'John Doe',
        phone: '9876543210',
        clientType: 'InvalidType'
      };

      const result = CreateClientSchema.safeParse(invalidClient);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['clientType']);
    });

    it('should reject client with negative credit limit', () => {
      const invalidClient = {
        name: 'John Doe',
        phone: '9876543210',
        clientType: 'Retail',
        creditLimit: -1000
      };

      const result = CreateClientSchema.safeParse(invalidClient);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['creditLimit']);
    });
  });

  describe('UpdateClientSchema', () => {
    it('should validate partial client updates', () => {
      const partialUpdate = {
        name: 'Updated Name',
        creditLimit: 15000
      };

      const result = UpdateClientSchema.safeParse(partialUpdate);
      expect(result.success).toBe(true);
    });

    it('should validate empty update object', () => {
      const emptyUpdate = {};

      const result = UpdateClientSchema.safeParse(emptyUpdate);
      expect(result.success).toBe(true);
    });
  });
});

describe('Validation Schemas - Stock Item', () => {
  describe('CreateStockItemSchema', () => {
    it('should validate a valid stock item creation request', () => {
      const validStockItem = {
        name: 'Test Product',
        sku: 'TEST-001',
        quantity: 100,
        costPrice: 50.0,
        sellingPrice: 75.0,
        minStockLevel: 10,
        category: 'Electronics',
        unit: 'pcs',
        description: 'Test product description'
      };

      const result = CreateStockItemSchema.safeParse(validStockItem);
      expect(result.success).toBe(true);
    });

    it('should validate stock item with only required fields', () => {
      const minimalStockItem = {
        name: 'Test Product',
        sku: 'TEST-001',
        quantity: 100,
        costPrice: 50.0,
        sellingPrice: 75.0,
        minStockLevel: 10,
        unit: 'pcs'
      };

      const result = CreateStockItemSchema.safeParse(minimalStockItem);
      expect(result.success).toBe(true);
    });

    it('should reject stock item with selling price less than cost price', () => {
      const invalidStockItem = {
        name: 'Test Product',
        sku: 'TEST-001',
        quantity: 100,
        costPrice: 75.0,
        sellingPrice: 50.0, // less than cost price
        minStockLevel: 10,
        unit: 'pcs'
      };

      const result = CreateStockItemSchema.safeParse(invalidStockItem);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['sellingPrice']);
    });

    it('should reject stock item with invalid SKU', () => {
      const invalidStockItem = {
        name: 'Test Product',
        sku: 'AB', // too short
        quantity: 100,
        costPrice: 50.0,
        sellingPrice: 75.0,
        minStockLevel: 10,
        unit: 'pcs'
      };

      const result = CreateStockItemSchema.safeParse(invalidStockItem);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['sku']);
    });

    it('should reject stock item with negative quantity', () => {
      const invalidStockItem = {
        name: 'Test Product',
        sku: 'TEST-001',
        quantity: -10,
        costPrice: 50.0,
        sellingPrice: 75.0,
        minStockLevel: 10,
        unit: 'pcs'
      };

      const result = CreateStockItemSchema.safeParse(invalidStockItem);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['quantity']);
    });
  });
});

describe('Validation Schemas - Bill', () => {
  describe('CreateBillSchema', () => {
    it('should validate a valid bill creation request', () => {
      const validBill = {
        clientId: 'client-123',
        date: '2023-01-01T00:00:00Z',
        lineItems: [
          {
            stockItemId: 'stock-123',
            quantity: 2,
            pricePerUnit: 100.0
          },
          {
            stockItemId: 'stock-456',
            quantity: 1,
            pricePerUnit: 50.0
          }
        ]
      };

      const result = CreateBillSchema.safeParse(validBill);
      expect(result.success).toBe(true);
    });

    it('should reject bill with no line items', () => {
      const invalidBill = {
        clientId: 'client-123',
        date: '2023-01-01T00:00:00Z',
        lineItems: []
      };

      const result = CreateBillSchema.safeParse(invalidBill);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['lineItems']);
    });

    it('should reject bill with invalid date', () => {
      const invalidBill = {
        clientId: 'client-123',
        date: 'invalid-date',
        lineItems: [
          {
            stockItemId: 'stock-123',
            quantity: 2,
            pricePerUnit: 100.0
          }
        ]
      };

      const result = CreateBillSchema.safeParse(invalidBill);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['date']);
    });
  });

  describe('CreateBillLineItemSchema', () => {
    it('should validate valid line item', () => {
      const validLineItem = {
        stockItemId: 'stock-123',
        quantity: 5,
        pricePerUnit: 25.50
      };

      const result = CreateBillLineItemSchema.safeParse(validLineItem);
      expect(result.success).toBe(true);
    });

    it('should reject line item with zero quantity', () => {
      const invalidLineItem = {
        stockItemId: 'stock-123',
        quantity: 0,
        pricePerUnit: 25.50
      };

      const result = CreateBillLineItemSchema.safeParse(invalidLineItem);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['quantity']);
    });

    it('should reject line item with negative price', () => {
      const invalidLineItem = {
        stockItemId: 'stock-123',
        quantity: 5,
        pricePerUnit: -25.50
      };

      const result = CreateBillLineItemSchema.safeParse(invalidLineItem);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['pricePerUnit']);
    });
  });
});

describe('Validation Schemas - Payment', () => {
  describe('CreatePaymentSchema', () => {
    it('should validate a valid payment creation request', () => {
      const validPayment = {
        billId: 'bill-123',
        amount: 100.0,
        date: '2023-01-01T00:00:00Z',
        mode: 'Cash',
        reference: 'REF-001',
        notes: 'Payment received'
      };

      const result = CreatePaymentSchema.safeParse(validPayment);
      expect(result.success).toBe(true);
    });

    it('should validate payment with only required fields', () => {
      const minimalPayment = {
        billId: 'bill-123',
        amount: 100.0,
        date: '2023-01-01T00:00:00Z',
        mode: 'UPI'
      };

      const result = CreatePaymentSchema.safeParse(minimalPayment);
      expect(result.success).toBe(true);
    });

    it('should reject payment with invalid mode', () => {
      const invalidPayment = {
        billId: 'bill-123',
        amount: 100.0,
        date: '2023-01-01T00:00:00Z',
        mode: 'Credit Card'
      };

      const result = CreatePaymentSchema.safeParse(invalidPayment);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['mode']);
    });
  });
});

describe('Validation Schemas - Filters', () => {
  describe('PaginationSchema', () => {
    it('should validate valid pagination parameters', () => {
      const validPagination = {
        page: 2,
        limit: 20,
        sortBy: 'name',
        sortOrder: 'asc'
      };

      const result = PaginationSchema.safeParse(validPagination);
      expect(result.success).toBe(true);
    });

    it('should apply default values', () => {
      const emptyPagination = {};

      const result = PaginationSchema.safeParse(emptyPagination);
      expect(result.success).toBe(true);
      expect(result.data?.page).toBe(1);
      expect(result.data?.limit).toBe(10);
      expect(result.data?.sortOrder).toBe('desc');
    });

    it('should coerce string numbers to numbers', () => {
      const stringPagination = {
        page: '3',
        limit: '25'
      };

      const result = PaginationSchema.safeParse(stringPagination);
      expect(result.success).toBe(true);
      expect(result.data?.page).toBe(3);
      expect(result.data?.limit).toBe(25);
    });
  });

  describe('BillFiltersSchema', () => {
    it('should validate date range filters', () => {
      const validFilters = {
        dateFrom: '2023-01-01',
        dateTo: '2023-12-31',
        status: 'Paid'
      };

      const result = BillFiltersSchema.safeParse(validFilters);
      expect(result.success).toBe(true);
    });

    it('should reject invalid date ranges', () => {
      const invalidFilters = {
        dateFrom: '2023-12-31',
        dateTo: '2023-01-01' // dateFrom is after dateTo
      };

      const result = BillFiltersSchema.safeParse(invalidFilters);
      expect(result.success).toBe(false);
      expect(result.error?.errors[0].path).toEqual(['dateTo']);
    });
  });
});

describe('Custom Validation Functions', () => {
  describe('validateUniqueLineItems', () => {
    it('should return true for unique stock item IDs', () => {
      const lineItems = [
        { stockItemId: 'stock-1' },
        { stockItemId: 'stock-2' },
        { stockItemId: 'stock-3' }
      ];

      expect(validateUniqueLineItems(lineItems)).toBe(true);
    });

    it('should return false for duplicate stock item IDs', () => {
      const lineItems = [
        { stockItemId: 'stock-1' },
        { stockItemId: 'stock-2' },
        { stockItemId: 'stock-1' } // duplicate
      ];

      expect(validateUniqueLineItems(lineItems)).toBe(false);
    });
  });

  describe('validatePaymentAmount', () => {
    it('should return true when payment amount is less than or equal to outstanding', () => {
      expect(validatePaymentAmount(100, 150)).toBe(true);
      expect(validatePaymentAmount(100, 100)).toBe(true);
    });

    it('should return false when payment amount exceeds outstanding', () => {
      expect(validatePaymentAmount(150, 100)).toBe(false);
    });
  });

  describe('validateStockQuantity', () => {
    it('should return true when requested quantity is available', () => {
      expect(validateStockQuantity(5, 10)).toBe(true);
      expect(validateStockQuantity(10, 10)).toBe(true);
    });

    it('should return false when requested quantity exceeds available', () => {
      expect(validateStockQuantity(15, 10)).toBe(false);
    });
  });

  describe('formatZodError', () => {
    it('should format Zod errors correctly', () => {
      const schema = z.object({
        name: z.string().min(1, 'Name is required'),
        age: z.number().min(0, 'Age must be positive')
      });

      const result = schema.safeParse({ name: '', age: -1 });
      expect(result.success).toBe(false);

      if (!result.success) {
        const formatted = formatZodError(result.error);
        expect(formatted).toHaveProperty('name');
        expect(formatted).toHaveProperty('age');
        expect(formatted.name).toContain('Name is required');
        expect(formatted.age).toContain('Age must be positive');
      }
    });
  });
});