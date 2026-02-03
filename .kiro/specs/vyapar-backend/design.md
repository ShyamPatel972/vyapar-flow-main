# VyaparFlow Backend Design Document

## Overview

The VyaparFlow Backend is a Node.js/Express-based REST API server that provides comprehensive business management functionality with SQLite database integration. The system follows a layered architecture pattern with clear separation between API routes, business logic, data access, and database layers. The backend serves the existing React frontend and ensures data persistence through local SQLite files (.db, .db-shm, .db-wal).

## Architecture

### System Architecture

```mermaid
graph TB
    A[React Frontend] --> B[Express API Server]
    B --> C[Route Handlers]
    C --> D[Service Layer]
    D --> E[Repository Layer]
    E --> F[SQLite Database]
    
    G[Middleware] --> C
    H[Validation Layer] --> D
    I[Error Handler] --> B
    
    F --> J[.db file]
    F --> K[.db-shm file]
    F --> L[.db-wal file]
```

### Technology Stack

- **Runtime**: Node.js with TypeScript
- **Web Framework**: Express.js
- **Database**: SQLite with better-sqlite3 driver
- **Validation**: Zod schemas
- **Testing**: Vitest with property-based testing using fast-check
- **API Documentation**: OpenAPI/Swagger specification

### Architectural Patterns

- **Repository Pattern**: Data access abstraction
- **Service Layer Pattern**: Business logic encapsulation  
- **Dependency Injection**: Loose coupling between layers
- **Transaction Script**: Database transaction management
- **Error Boundary**: Centralized error handling

## Components and Interfaces

### Core Components

#### 1. Database Layer
- **SQLiteConnection**: Database connection management
- **MigrationRunner**: Schema versioning and updates
- **TransactionManager**: ACID transaction handling

#### 2. Repository Layer
- **ClientRepository**: Client CRUD operations
- **StockRepository**: Inventory management operations
- **BillRepository**: Bill and line item operations
- **PaymentRepository**: Payment transaction operations
- **StockMovementRepository**: Inventory audit trail

#### 3. Service Layer
- **ClientService**: Client business logic
- **StockService**: Inventory business logic
- **BillService**: Billing and payment processing
- **DashboardService**: Metrics calculation
- **ReportService**: Data aggregation and reporting

#### 4. API Layer
- **ClientController**: Client API endpoints
- **StockController**: Stock API endpoints
- **BillController**: Bill API endpoints
- **DashboardController**: Dashboard API endpoints

### Interface Definitions

```typescript
// Core Entity Interfaces
interface IClientRepository {
  create(client: CreateClientDto): Promise<Client>
  findById(id: string): Promise<Client | null>
  findAll(filters: ClientFilters): Promise<PaginatedResult<Client>>
  update(id: string, updates: UpdateClientDto): Promise<Client>
  delete(id: string): Promise<void>
  findByGstNumber(gstNumber: string): Promise<Client | null>
}

interface IStockRepository {
  create(item: CreateStockItemDto): Promise<StockItem>
  findById(id: string): Promise<StockItem | null>
  findAll(filters: StockFilters): Promise<PaginatedResult<StockItem>>
  update(id: string, updates: UpdateStockItemDto): Promise<StockItem>
  updateQuantity(id: string, quantity: number): Promise<void>
  findLowStock(): Promise<StockItem[]>
}

interface IBillRepository {
  create(bill: CreateBillDto): Promise<Bill>
  findById(id: string): Promise<Bill | null>
  findAll(filters: BillFilters): Promise<PaginatedResult<Bill>>
  addPayment(billId: string, payment: CreatePaymentDto): Promise<Payment>
  updateStatus(billId: string, status: BillStatus): Promise<void>
}
```

## Data Models

### Database Schema

#### Clients Table
```sql
CREATE TABLE clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  address TEXT,
  gst_number TEXT UNIQUE,
  client_type TEXT CHECK(client_type IN ('Retail', 'Wholesale', 'Other')) NOT NULL,
  credit_limit DECIMAL(10,2),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Stock Items Table
```sql
CREATE TABLE stock_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  quantity INTEGER NOT NULL DEFAULT 0,
  cost_price DECIMAL(10,2) NOT NULL,
  selling_price DECIMAL(10,2) NOT NULL,
  min_stock_level INTEGER NOT NULL DEFAULT 0,
  category TEXT,
  unit TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Bills Table
```sql
CREATE TABLE bills (
  id TEXT PRIMARY KEY,
  bill_number TEXT NOT NULL UNIQUE,
  client_id TEXT NOT NULL,
  date DATETIME NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  total_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
  status TEXT CHECK(status IN ('Paid', 'Partially Paid', 'Unpaid')) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id)
);
```

#### Bill Line Items Table
```sql
CREATE TABLE bill_line_items (
  id TEXT PRIMARY KEY,
  bill_id TEXT NOT NULL,
  stock_item_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  price_per_unit DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
  FOREIGN KEY (stock_item_id) REFERENCES stock_items(id)
);
```

#### Payments Table
```sql
CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  bill_id TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  date DATETIME NOT NULL,
  mode TEXT CHECK(mode IN ('Cash', 'UPI')) NOT NULL,
  reference TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE
);
```

#### Stock Movements Table
```sql
CREATE TABLE stock_movements (
  id TEXT PRIMARY KEY,
  stock_item_id TEXT NOT NULL,
  type TEXT CHECK(type IN ('Sale', 'Purchase', 'Adjustment')) NOT NULL,
  quantity INTEGER NOT NULL,
  reference TEXT,
  notes TEXT,
  date DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (stock_item_id) REFERENCES stock_items(id)
);
```

### Data Transfer Objects

```typescript
interface CreateClientDto {
  name: string
  phone: string
  email?: string
  address?: string
  gstNumber?: string
  clientType: 'Retail' | 'Wholesale' | 'Other'
  creditLimit?: number
}

interface CreateStockItemDto {
  name: string
  sku: string
  quantity: number
  costPrice: number
  sellingPrice: number
  minStockLevel: number
  category?: string
  unit: string
  description?: string
}

interface CreateBillDto {
  clientId: string
  date: Date
  lineItems: CreateBillLineItemDto[]
}

interface CreateBillLineItemDto {
  stockItemId: string
  quantity: number
  pricePerUnit: number
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated to eliminate redundancy:

- Properties related to data validation (2.1, 6.3, 7.1) can be combined into comprehensive validation properties
- Properties about database consistency (3.2, 4.2, 4.3) can be unified under transaction consistency
- Properties about calculation accuracy (4.5, 5.1, 5.3, 5.5) can be grouped under mathematical correctness
- Properties about referential integrity (2.4, 3.5) can be combined under constraint enforcement

### Core Properties

**Property 1: API Request Processing Consistency**
*For any* valid API request, the system should return a well-formed JSON response with appropriate HTTP status codes and proper error handling for invalid requests
**Validates: Requirements 1.3, 6.4, 7.1**

**Property 2: Database Transaction Integrity**
*For any* database operation that fails, all related changes should be rolled back and the system should return to its previous consistent state
**Validates: Requirements 1.4, 6.2, 7.2**

**Property 3: Client Management Consistency**
*For any* client operation (create, update, delete), the system should maintain data integrity, validate required fields, and enforce business rules about outstanding bills
**Validates: Requirements 2.1, 2.3, 2.4**

**Property 4: Client Search and Pagination**
*For any* client search query with pagination parameters, the system should return results that match the filter criteria and maintain consistent pagination behavior
**Validates: Requirements 2.2, 2.5**

**Property 5: Stock Management Audit Trail**
*For any* stock quantity change, the system should create corresponding stock movement records and maintain accurate inventory tracking
**Validates: Requirements 3.2, 3.4**

**Property 6: Stock Validation and Constraints**
*For any* stock item operation, the system should enforce unique SKU constraints, prevent deletion of referenced items, and correctly flag low stock items
**Validates: Requirements 3.1, 3.3, 3.5**

**Property 7: Bill Creation and Stock Integration**
*For any* new bill with line items, the system should generate unique bill numbers, validate stock availability, update inventory quantities, and create movement records
**Validates: Requirements 4.1, 4.2**

**Property 8: Payment Processing Consistency**
*For any* payment transaction, the system should create payment records, update bill status correctly, and maintain accurate payment totals
**Validates: Requirements 4.3, 4.5**

**Property 9: Bill Data Completeness**
*For any* bill retrieval request, the system should return complete bill information including all line items, payment history, and calculated totals
**Validates: Requirements 4.4**

**Property 10: Dashboard Metrics Accuracy**
*For any* dashboard metrics calculation, the system should compute real-time values accurately from current database state including sales, collections, and outstanding amounts
**Validates: Requirements 5.1, 5.2, 5.3, 5.5**

**Property 11: Low Stock Detection**
*For any* stock level check, the system should correctly identify and flag items that fall below their minimum stock levels
**Validates: Requirements 5.4**

**Property 12: Rate Limiting and Throttling**
*For any* sequence of API requests that exceeds defined limits, the system should implement proper throttling and return appropriate HTTP status codes
**Validates: Requirements 7.4**

## Error Handling

### Error Categories

1. **Validation Errors (400 Bad Request)**
   - Invalid input data format
   - Missing required fields
   - Business rule violations

2. **Authentication/Authorization Errors (401/403)**
   - Invalid API keys (future enhancement)
   - Insufficient permissions (future enhancement)

3. **Resource Errors (404 Not Found)**
   - Non-existent entities
   - Invalid resource identifiers

4. **Conflict Errors (409 Conflict)**
   - Duplicate unique constraints
   - Referential integrity violations

5. **Server Errors (500 Internal Server Error)**
   - Database connection failures
   - Unexpected system errors

### Error Response Format

```typescript
interface ErrorResponse {
  error: {
    code: string
    message: string
    details?: Record<string, string[]>
    timestamp: string
    requestId: string
  }
}
```

### Transaction Management

- All multi-table operations wrapped in database transactions
- Automatic rollback on any operation failure
- Optimistic locking for concurrent updates
- Connection pooling for performance

## Testing Strategy

### Dual Testing Approach

The system will implement both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests** verify specific examples, edge cases, and error conditions
- **Property tests** verify universal properties that should hold across all inputs
- Together they provide comprehensive coverage: unit tests catch concrete bugs, property tests verify general correctness

### Unit Testing Requirements

Unit tests will cover:
- Specific examples that demonstrate correct behavior
- Integration points between components
- Error handling scenarios
- Database migration scripts

### Property-Based Testing Requirements

- **Testing Library**: fast-check for TypeScript/Node.js property-based testing
- **Test Configuration**: Minimum 100 iterations per property test for thorough coverage
- **Property Tagging**: Each property-based test tagged with format: '**Feature: vyapar-backend, Property {number}: {property_text}**'
- **Property Implementation**: Each correctness property implemented by a single property-based test
- **Test Generators**: Smart generators that constrain to valid input spaces for realistic testing

### API Testing Strategy

- **Integration Tests**: Full API endpoint testing with real database
- **Contract Tests**: Ensure API responses match OpenAPI specification
- **Performance Tests**: Load testing for concurrent operations
- **Database Tests**: Schema validation and migration testing

### Test Data Management

- **Test Database**: Separate SQLite database for testing
- **Data Fixtures**: Predefined test data sets for consistent testing
- **Data Generators**: Property-based test generators for random valid data
- **Cleanup Strategy**: Automatic test data cleanup between test runs