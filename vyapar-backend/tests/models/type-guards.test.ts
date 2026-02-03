import { describe, it, expect } from 'vitest';
import {
  isClientType,
  isBillStatus,
  isPaymentMode,
  isStockMovementType,
  isClient,
  isStockItem,
  isBill,
  isBillLineItem,
  isPayment,
  isStockMovement,
  isValidEmail,
  isValidPhone,
  isValidGSTNumber,
  isValidSKU,
  isPositiveNumber,
  isNonNegativeNumber,
  isValidDate,
  isValidDateString
} from '../../src/models/type-guards';

describe('Type Guards - Enum Validation', () => {
  describe('isClientType', () => {
    it('should return true for valid client types', () => {
      expect(isClientType('Retail')).toBe(true);
      expect(isClientType('Wholesale')).toBe(true);
      expect(isClientType('Other')).toBe(true);
    });

    it('should return false for invalid client types', () => {
      expect(isClientType('Invalid')).toBe(false);
      expect(isClientType('')).toBe(false);
      expect(isClientType(null)).toBe(false);
      expect(isClientType(123)).toBe(false);
    });
  });

  describe('isBillStatus', () => {
    it('should return true for valid bill statuses', () => {
      expect(isBillStatus('Paid')).toBe(true);
      expect(isBillStatus('Partially Paid')).toBe(true);
      expect(isBillStatus('Unpaid')).toBe(true);
    });

    it('should return false for invalid bill statuses', () => {
      expect(isBillStatus('Invalid')).toBe(false);
      expect(isBillStatus('')).toBe(false);
      expect(isBillStatus(null)).toBe(false);
    });
  });

  describe('isPaymentMode', () => {
    it('should return true for valid payment modes', () => {
      expect(isPaymentMode('Cash')).toBe(true);
      expect(isPaymentMode('UPI')).toBe(true);
    });

    it('should return false for invalid payment modes', () => {
      expect(isPaymentMode('Credit Card')).toBe(false);
      expect(isPaymentMode('')).toBe(false);
      expect(isPaymentMode(null)).toBe(false);
    });
  });

  describe('isStockMovementType', () => {
    it('should return true for valid stock movement types', () => {
      expect(isStockMovementType('Sale')).toBe(true);
      expect(isStockMovementType('Purchase')).toBe(true);
      expect(isStockMovementType('Adjustment')).toBe(true);
    });

    it('should return false for invalid stock movement types', () => {
      expect(isStockMovementType('Invalid')).toBe(false);
      expect(isStockMovementType('')).toBe(false);
      expect(isStockMovementType(null)).toBe(false);
    });
  });
});

describe('Type Guards - Entity Validation', () => {
  describe('isClient', () => {
    it('should return true for valid client object', () => {
      const validClient = {
        id: 'client-1',
        name: 'John Doe',
        phone: '9876543210',
        email: 'john@example.com',
        address: '123 Main St',
        gstNumber: '27ABCDE1234F1Z5',
        clientType: 'Retail',
        creditLimit: 10000,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      expect(isClient(validClient)).toBe(true);
    });

    it('should return true for client with optional fields undefined', () => {
      const validClient = {
        id: 'client-1',
        name: 'John Doe',
        phone: '9876543210',
        clientType: 'Retail',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      expect(isClient(validClient)).toBe(true);
    });

    it('should return false for invalid client object', () => {
      const invalidClient = {
        id: 'client-1',
        name: 'John Doe',
        // missing phone
        clientType: 'Retail',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      expect(isClient(invalidClient)).toBe(false);
    });
  });

  describe('isStockItem', () => {
    it('should return true for valid stock item object', () => {
      const validStockItem = {
        id: 'stock-1',
        name: 'Test Item',
        sku: 'TEST-001',
        quantity: 100,
        costPrice: 50.0,
        sellingPrice: 75.0,
        minStockLevel: 10,
        category: 'Electronics',
        unit: 'pcs',
        description: 'Test description',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      expect(isStockItem(validStockItem)).toBe(true);
    });

    it('should return false for invalid stock item object', () => {
      const invalidStockItem = {
        id: 'stock-1',
        name: 'Test Item',
        sku: 'TEST-001',
        // missing quantity
        costPrice: 50.0,
        sellingPrice: 75.0,
        minStockLevel: 10,
        unit: 'pcs',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      expect(isStockItem(invalidStockItem)).toBe(false);
    });
  });
});

describe('Utility Validation Functions', () => {
  describe('isValidEmail', () => {
    it('should return true for valid email addresses', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.in')).toBe(true);
      expect(isValidEmail('test+tag@example.org')).toBe(true);
    });

    it('should return false for invalid email addresses', () => {
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('test..test@example.com')).toBe(false);
    });
  });

  describe('isValidPhone', () => {
    it('should return true for valid Indian phone numbers', () => {
      expect(isValidPhone('9876543210')).toBe(true);
      expect(isValidPhone('8123456789')).toBe(true);
      expect(isValidPhone('7000000000')).toBe(true);
      expect(isValidPhone('6999999999')).toBe(true);
    });

    it('should return false for invalid phone numbers', () => {
      expect(isValidPhone('1234567890')).toBe(false); // starts with 1
      expect(isValidPhone('98765432')).toBe(false); // too short
      expect(isValidPhone('98765432100')).toBe(false); // too long
      expect(isValidPhone('abcdefghij')).toBe(false); // non-numeric
    });
  });

  describe('isValidGSTNumber', () => {
    it('should return true for valid GST numbers', () => {
      expect(isValidGSTNumber('27ABCDE1234F1Z5')).toBe(true);
      expect(isValidGSTNumber('09ABCDE1234F2Z8')).toBe(true);
    });

    it('should return false for invalid GST numbers', () => {
      expect(isValidGSTNumber('27ABCDE1234F1Z')).toBe(false); // too short
      expect(isValidGSTNumber('27ABCDE1234F1Z55')).toBe(false); // too long
      expect(isValidGSTNumber('27abcde1234f1z5')).toBe(false); // lowercase
      expect(isValidGSTNumber('XYABCDE1234F1Z5')).toBe(false); // invalid state code
    });
  });

  describe('isValidSKU', () => {
    it('should return true for valid SKUs', () => {
      expect(isValidSKU('ABC123')).toBe(true);
      expect(isValidSKU('PROD-001')).toBe(true);
      expect(isValidSKU('item_123')).toBe(true);
      expect(isValidSKU('A1B2C3D4E5F6G7H8I9J0')).toBe(true); // 20 chars
    });

    it('should return false for invalid SKUs', () => {
      expect(isValidSKU('AB')).toBe(false); // too short
      expect(isValidSKU('A1B2C3D4E5F6G7H8I9J0K')).toBe(false); // too long
      expect(isValidSKU('ABC 123')).toBe(false); // contains space
      expect(isValidSKU('ABC@123')).toBe(false); // invalid character
    });
  });

  describe('isPositiveNumber', () => {
    it('should return true for positive numbers', () => {
      expect(isPositiveNumber(1)).toBe(true);
      expect(isPositiveNumber(0.1)).toBe(true);
      expect(isPositiveNumber(1000)).toBe(true);
    });

    it('should return false for non-positive numbers', () => {
      expect(isPositiveNumber(0)).toBe(false);
      expect(isPositiveNumber(-1)).toBe(false);
      expect(isPositiveNumber(NaN)).toBe(false);
    });
  });

  describe('isNonNegativeNumber', () => {
    it('should return true for non-negative numbers', () => {
      expect(isNonNegativeNumber(0)).toBe(true);
      expect(isNonNegativeNumber(1)).toBe(true);
      expect(isNonNegativeNumber(0.1)).toBe(true);
    });

    it('should return false for negative numbers', () => {
      expect(isNonNegativeNumber(-1)).toBe(false);
      expect(isNonNegativeNumber(-0.1)).toBe(false);
      expect(isNonNegativeNumber(NaN)).toBe(false);
    });
  });

  describe('isValidDate', () => {
    it('should return true for valid dates', () => {
      expect(isValidDate(new Date())).toBe(true);
      expect(isValidDate(new Date('2023-01-01'))).toBe(true);
    });

    it('should return false for invalid dates', () => {
      expect(isValidDate(new Date('invalid'))).toBe(false);
      expect(isValidDate(new Date('2023-13-01'))).toBe(false);
    });
  });

  describe('isValidDateString', () => {
    it('should return true for valid date strings', () => {
      expect(isValidDateString('2023-01-01')).toBe(true);
      expect(isValidDateString('2023-12-31T23:59:59Z')).toBe(true);
    });

    it('should return false for invalid date strings', () => {
      expect(isValidDateString('invalid-date')).toBe(false);
      expect(isValidDateString('2023-13-01')).toBe(false);
      expect(isValidDateString('')).toBe(false);
    });
  });
});