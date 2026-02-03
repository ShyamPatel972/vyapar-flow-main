import { describe, it, expect } from 'vitest';
import {
  Client,
  StockItem,
  Bill,
  BillLineItem,
  Payment,
  ClientResponseDto,
  StockItemResponseDto,
  BillResponseDto,
  BillLineItemResponseDto,
  PaymentResponseDto
} from '../../src/models';

// Helper functions to transform entities to DTOs (these would typically be in service/utility files)
function clientToResponseDto(client: Client, outstandingAmount?: number): ClientResponseDto {
  return {
    id: client.id,
    name: client.name,
    phone: client.phone,
    email: client.email,
    address: client.address,
    gstNumber: client.gstNumber,
    clientType: client.clientType,
    creditLimit: client.creditLimit,
    outstandingAmount,
    createdAt: client.createdAt.toISOString(),
    updatedAt: client.updatedAt.toISOString()
  };
}

function stockItemToResponseDto(stockItem: StockItem): StockItemResponseDto {
  const isLowStock = stockItem.quantity <= stockItem.minStockLevel;
  const inventoryValue = stockItem.quantity * stockItem.costPrice;

  return {
    id: stockItem.id,
    name: stockItem.name,
    sku: stockItem.sku,
    quantity: stockItem.quantity,
    costPrice: stockItem.costPrice,
    sellingPrice: stockItem.sellingPrice,
    minStockLevel: stockItem.minStockLevel,
    category: stockItem.category,
    unit: stockItem.unit,
    description: stockItem.description,
    isLowStock,
    inventoryValue,
    createdAt: stockItem.createdAt.toISOString(),
    updatedAt: stockItem.updatedAt.toISOString()
  };
}

function billLineItemToResponseDto(lineItem: BillLineItem): BillLineItemResponseDto {
  return {
    id: lineItem.id,
    stockItemId: lineItem.stockItemId,
    itemName: lineItem.itemName,
    quantity: lineItem.quantity,
    pricePerUnit: lineItem.pricePerUnit,
    totalPrice: lineItem.totalPrice
  };
}

function billToResponseDto(bill: Bill, clientName: string, lineItems: BillLineItem[]): BillResponseDto {
  const outstandingAmount = bill.totalAmount - bill.totalPaid;

  return {
    id: bill.id,
    billNumber: bill.billNumber,
    clientId: bill.clientId,
    clientName,
    date: bill.date.toISOString(),
    totalAmount: bill.totalAmount,
    totalPaid: bill.totalPaid,
    outstandingAmount,
    status: bill.status,
    lineItems: lineItems.map(billLineItemToResponseDto),
    createdAt: bill.createdAt.toISOString(),
    updatedAt: bill.updatedAt.toISOString()
  };
}

function paymentToResponseDto(payment: Payment): PaymentResponseDto {
  return {
    id: payment.id,
    billId: payment.billId,
    amount: payment.amount,
    date: payment.date.toISOString(),
    mode: payment.mode,
    reference: payment.reference,
    notes: payment.notes,
    createdAt: payment.createdAt.toISOString()
  };
}

describe('DTO Transformations', () => {
  describe('Client Entity to Response DTO', () => {
    it('should transform client entity to response DTO correctly', () => {
      const client: Client = {
        id: 'client-123',
        name: 'John Doe',
        phone: '9876543210',
        email: 'john@example.com',
        address: '123 Main St',
        gstNumber: '27ABCDE1234F1Z5',
        clientType: 'Retail',
        creditLimit: 10000,
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-02T00:00:00Z')
      };

      const responseDto = clientToResponseDto(client, 5000);

      expect(responseDto).toEqual({
        id: 'client-123',
        name: 'John Doe',
        phone: '9876543210',
        email: 'john@example.com',
        address: '123 Main St',
        gstNumber: '27ABCDE1234F1Z5',
        clientType: 'Retail',
        creditLimit: 10000,
        outstandingAmount: 5000,
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-02T00:00:00.000Z'
      });
    });

    it('should handle client with optional fields undefined', () => {
      const client: Client = {
        id: 'client-123',
        name: 'John Doe',
        phone: '9876543210',
        clientType: 'Retail',
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-02T00:00:00Z')
      };

      const responseDto = clientToResponseDto(client);

      expect(responseDto.email).toBeUndefined();
      expect(responseDto.address).toBeUndefined();
      expect(responseDto.gstNumber).toBeUndefined();
      expect(responseDto.creditLimit).toBeUndefined();
      expect(responseDto.outstandingAmount).toBeUndefined();
    });
  });

  describe('Stock Item Entity to Response DTO', () => {
    it('should transform stock item entity to response DTO correctly', () => {
      const stockItem: StockItem = {
        id: 'stock-123',
        name: 'Test Product',
        sku: 'TEST-001',
        quantity: 50,
        costPrice: 100,
        sellingPrice: 150,
        minStockLevel: 10,
        category: 'Electronics',
        unit: 'pcs',
        description: 'Test product description',
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-02T00:00:00Z')
      };

      const responseDto = stockItemToResponseDto(stockItem);

      expect(responseDto).toEqual({
        id: 'stock-123',
        name: 'Test Product',
        sku: 'TEST-001',
        quantity: 50,
        costPrice: 100,
        sellingPrice: 150,
        minStockLevel: 10,
        category: 'Electronics',
        unit: 'pcs',
        description: 'Test product description',
        isLowStock: false, // 50 > 10
        inventoryValue: 5000, // 50 * 100
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-02T00:00:00.000Z'
      });
    });

    it('should correctly identify low stock items', () => {
      const lowStockItem: StockItem = {
        id: 'stock-123',
        name: 'Low Stock Product',
        sku: 'LOW-001',
        quantity: 5,
        costPrice: 100,
        sellingPrice: 150,
        minStockLevel: 10,
        unit: 'pcs',
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-02T00:00:00Z')
      };

      const responseDto = stockItemToResponseDto(lowStockItem);

      expect(responseDto.isLowStock).toBe(true);
      expect(responseDto.inventoryValue).toBe(500); // 5 * 100
    });

    it('should handle stock item at minimum level', () => {
      const stockItem: StockItem = {
        id: 'stock-123',
        name: 'Min Stock Product',
        sku: 'MIN-001',
        quantity: 10,
        costPrice: 100,
        sellingPrice: 150,
        minStockLevel: 10,
        unit: 'pcs',
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-02T00:00:00Z')
      };

      const responseDto = stockItemToResponseDto(stockItem);

      expect(responseDto.isLowStock).toBe(true); // quantity <= minStockLevel
    });
  });

  describe('Bill Entity to Response DTO', () => {
    it('should transform bill entity to response DTO correctly', () => {
      const bill: Bill = {
        id: 'bill-123',
        billNumber: 'BILL-001',
        clientId: 'client-123',
        date: new Date('2023-01-01T00:00:00Z'),
        totalAmount: 1000,
        totalPaid: 600,
        status: 'Partially Paid',
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-02T00:00:00Z')
      };

      const lineItems: BillLineItem[] = [
        {
          id: 'line-1',
          billId: 'bill-123',
          stockItemId: 'stock-1',
          itemName: 'Product 1',
          quantity: 2,
          pricePerUnit: 300,
          totalPrice: 600
        },
        {
          id: 'line-2',
          billId: 'bill-123',
          stockItemId: 'stock-2',
          itemName: 'Product 2',
          quantity: 1,
          pricePerUnit: 400,
          totalPrice: 400
        }
      ];

      const responseDto = billToResponseDto(bill, 'John Doe', lineItems);

      expect(responseDto).toEqual({
        id: 'bill-123',
        billNumber: 'BILL-001',
        clientId: 'client-123',
        clientName: 'John Doe',
        date: '2023-01-01T00:00:00.000Z',
        totalAmount: 1000,
        totalPaid: 600,
        outstandingAmount: 400, // 1000 - 600
        status: 'Partially Paid',
        lineItems: [
          {
            id: 'line-1',
            stockItemId: 'stock-1',
            itemName: 'Product 1',
            quantity: 2,
            pricePerUnit: 300,
            totalPrice: 600
          },
          {
            id: 'line-2',
            stockItemId: 'stock-2',
            itemName: 'Product 2',
            quantity: 1,
            pricePerUnit: 400,
            totalPrice: 400
          }
        ],
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-02T00:00:00.000Z'
      });
    });

    it('should handle fully paid bill', () => {
      const paidBill: Bill = {
        id: 'bill-123',
        billNumber: 'BILL-001',
        clientId: 'client-123',
        date: new Date('2023-01-01T00:00:00Z'),
        totalAmount: 1000,
        totalPaid: 1000,
        status: 'Paid',
        createdAt: new Date('2023-01-01T00:00:00Z'),
        updatedAt: new Date('2023-01-02T00:00:00Z')
      };

      const responseDto = billToResponseDto(paidBill, 'John Doe', []);

      expect(responseDto.outstandingAmount).toBe(0);
      expect(responseDto.status).toBe('Paid');
    });
  });

  describe('Payment Entity to Response DTO', () => {
    it('should transform payment entity to response DTO correctly', () => {
      const payment: Payment = {
        id: 'payment-123',
        billId: 'bill-123',
        amount: 500,
        date: new Date('2023-01-01T00:00:00Z'),
        mode: 'UPI',
        reference: 'UPI-REF-123',
        notes: 'Payment via UPI',
        createdAt: new Date('2023-01-01T00:00:00Z')
      };

      const responseDto = paymentToResponseDto(payment);

      expect(responseDto).toEqual({
        id: 'payment-123',
        billId: 'bill-123',
        amount: 500,
        date: '2023-01-01T00:00:00.000Z',
        mode: 'UPI',
        reference: 'UPI-REF-123',
        notes: 'Payment via UPI',
        createdAt: '2023-01-01T00:00:00.000Z'
      });
    });

    it('should handle payment with optional fields undefined', () => {
      const payment: Payment = {
        id: 'payment-123',
        billId: 'bill-123',
        amount: 500,
        date: new Date('2023-01-01T00:00:00Z'),
        mode: 'Cash',
        createdAt: new Date('2023-01-01T00:00:00Z')
      };

      const responseDto = paymentToResponseDto(payment);

      expect(responseDto.reference).toBeUndefined();
      expect(responseDto.notes).toBeUndefined();
    });
  });
});