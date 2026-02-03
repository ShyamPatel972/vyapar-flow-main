// Data Transfer Objects for API requests and responses

import { ClientType, BillStatus, PaymentMode, StockMovementType } from './entities';

// Client DTOs
export interface CreateClientDto {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType: ClientType;
  creditLimit?: number;
}

export interface UpdateClientDto {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType?: ClientType;
  creditLimit?: number;
}

export interface ClientResponseDto {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  clientType: ClientType;
  creditLimit?: number;
  outstandingAmount?: number;
  createdAt: string;
  updatedAt: string;
}

// Stock Item DTOs
export interface CreateStockItemDto {
  name: string;
  quantity: number;
  price: number;
  category?: string;
  description?: string;
}

export interface UpdateStockItemDto {
  name?: string;
  quantity?: number;
  price?: number;
  category?: string;
  description?: string;
}

export interface StockItemResponseDto {
  id: string;
  name: string;
  quantity: number;
  price: number;
  category?: string;
  description?: string;
  inventoryValue: number;
  createdAt: string;
  updatedAt: string;
}

// Bill DTOs
export interface CreateBillLineItemDto {
  stockItemId: string;
  quantity: number;
  pricePerUnit: number;
}

export interface CreateBillDto {
  billNumber: string;
  clientId: string;
  date: string; // ISO date string
  lineItems: CreateBillLineItemDto[];
}

export interface UpdateBillDto {
  clientId?: string;
  date?: string;
  status?: BillStatus;
}

export interface BillLineItemResponseDto {
  id: string;
  stockItemId: string;
  itemName: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
}

export interface BillResponseDto {
  id: string;
  billNumber: string;
  clientId: string;
  clientName: string;
  date: string;
  totalAmount: number;
  totalPaid: number;
  outstandingAmount: number;
  status: BillStatus;
  lineItems: BillLineItemResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface BillSummaryDto {
  id: string;
  billNumber: string;
  clientName: string;
  date: string;
  totalAmount: number;
  totalPaid: number;
  outstandingAmount: number;
  status: BillStatus;
}

// Payment DTOs
export interface CreatePaymentDto {
  billId: string;
  amount: number;
  date: string; // ISO date string
  mode: PaymentMode;
  reference?: string;
  notes?: string;
}

export interface PaymentResponseDto {
  id: string;
  billId: string;
  amount: number;
  date: string;
  mode: PaymentMode;
  reference?: string;
  notes?: string;
  createdAt: string;
}

// Stock Movement DTOs
export interface CreateStockMovementDto {
  stockItemId: string;
  type: StockMovementType;
  quantity: number;
  reference?: string;
  notes?: string;
  date: string; // ISO date string
}

export interface StockMovementResponseDto {
  id: string;
  stockItemId: string;
  stockItemName: string;
  type: StockMovementType;
  quantity: number;
  reference?: string;
  notes?: string;
  date: string;
  createdAt: string;
}

// Filter and Pagination DTOs
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ClientFilters extends PaginationParams {
  search?: string;
  clientType?: ClientType;
  hasOutstanding?: boolean;
}

export interface StockFilters extends PaginationParams {
  search?: string;
  category?: string;
  lowStock?: boolean;
}

export interface BillFilters extends PaginationParams {
  clientId?: string;
  status?: BillStatus;
  dateFrom?: string;
  dateTo?: string;
}

export interface PaymentFilters extends PaginationParams {
  billId?: string;
  mode?: PaymentMode;
  dateFrom?: string;
  dateTo?: string;
}

export interface StockMovementFilters extends PaginationParams {
  stockItemId?: string;
  type?: StockMovementType;
  dateFrom?: string;
  dateTo?: string;
}

// Paginated Response DTO
export interface PaginatedResponseDto<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Dashboard DTOs
export interface DashboardMetricsDto {
  totalSales: number;
  totalCollections: number;
  totalOutstanding: number;
  lowStockCount: number;
  recentBills: BillSummaryDto[];
  topClients: ClientResponseDto[];
}

// Error Response DTO
export interface ErrorResponseDto {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
    timestamp: string;
    requestId: string;
  };
}