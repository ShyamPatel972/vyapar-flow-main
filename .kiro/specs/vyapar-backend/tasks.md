# Implementation Plan

- [x] 1. Set up project structure and core dependencies





  - Create backend directory structure with src/, tests/, and config folders
  - Initialize package.json with TypeScript, Express, SQLite, and testing dependencies
  - Configure TypeScript compilation and build scripts
  - Set up ESLint and Prettier for code quality
  - _Requirements: 1.1, 6.1_

- [-] 2. Implement database layer and schema



  - [x] 2.1 Create SQLite database connection utilities


    - Write database connection manager with proper error handling
    - Implement connection pooling and transaction management
    - _Requirements: 1.1, 1.2, 6.2_

  - [x] 2.2 Design and implement database schema


    - Create SQL migration files for all tables (clients, stock_items, bills, bill_line_items, payments, stock_movements)
    - Implement foreign key constraints and indexes
    - Add database initialization script
    - _Requirements: 1.1, 1.2, 6.1_

  - [x] 2.3 Write property test for database initialization


    - **Property 1: API Request Processing Consistency**
    - **Validates: Requirements 1.3, 6.4, 7.1**

  - [x] 2.4 Write property test for transaction integrity


    - **Property 2: Database Transaction Integrity**
    - **Validates: Requirements 1.4, 6.2, 7.2**

- [x] 3. Create data models and validation schemas



  - [x] 3.1 Implement TypeScript interfaces and DTOs


    - Define all entity interfaces matching database schema
    - Create data transfer objects for API requests/responses
    - Implement type guards and validation utilities
    - _Requirements: 2.1, 3.1, 4.1, 6.3_

  - [x] 3.2 Set up Zod validation schemas


    - Create validation schemas for all API endpoints
    - Implement custom validation rules for business logic
    - Add error message customization
    - _Requirements: 2.1, 6.3, 7.1_

  - [x] 3.3 Write unit tests for data models and validation


    - Test entity creation and validation
    - Test DTO transformations
    - Test validation error scenarios
    - _Requirements: 2.1, 6.3, 7.1_

- [ ] 4. Implement repository layer

  - [x] 4.1 Create base repository with common CRUD operations
    - Implement generic repository interface
    - Add pagination, filtering, and sorting utilities
    - Create transaction wrapper methods
    - _Requirements: 2.2, 6.2_

  - [x] 4.2 Implement ClientRepository
    - Create client CRUD operations with validation
    - Add client search and filtering methods
    - Implement outstanding amount calculation
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [-] 4.3 Write property test for client management
    - **Property 3: Client Management Consistency**
    - **Validates: Requirements 2.1, 2.3, 2.4**

  - [ ] 4.4 Write property test for client search and pagination
    - **Property 4: Client Search and Pagination**
    - **Validates: Requirements 2.2, 2.5**

  - [ ] 4.5 Implement StockRepository
    - Create stock item CRUD operations
    - Add quantity update methods with audit trail
    - Implement low stock detection queries
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ] 4.6 Write property test for stock management audit trail
    - **Property 5: Stock Management Audit Trail**
    - **Validates: Requirements 3.2, 3.4**

  - [ ] 4.7 Write property test for stock validation and constraints
    - **Property 6: Stock Validation and Constraints**
    - **Validates: Requirements 3.1, 3.3, 3.5**

  - [ ] 4.8 Implement BillRepository and PaymentRepository
    - Create bill CRUD operations with line items
    - Add payment processing methods
    - Implement bill status calculation logic
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ] 4.9 Write property test for bill creation and stock integration
    - **Property 7: Bill Creation and Stock Integration**
    - **Validates: Requirements 4.1, 4.2**

  - [ ] 4.10 Write property test for payment processing consistency
    - **Property 8: Payment Processing Consistency**
    - **Validates: Requirements 4.3, 4.5**

  - [ ] 4.11 Write property test for bill data completeness
    - **Property 9: Bill Data Completeness**
    - **Validates: Requirements 4.4**

- [ ] 5. Checkpoint - Ensure all repository tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement service layer
  - [ ] 6.1 Create ClientService with business logic
    - Implement client management operations
    - Add business rule validation (credit limits, outstanding checks)
    - Create client search and filtering logic
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ] 6.2 Create StockService with inventory management
    - Implement stock operations with movement tracking
    - Add low stock alert logic
    - Create inventory valuation calculations
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ] 6.3 Create BillService with billing logic
    - Implement bill creation with stock validation
    - Add payment processing with status updates
    - Create bill calculation and validation logic
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ] 6.4 Create DashboardService for metrics calculation
    - Implement real-time dashboard metrics
    - Add sales and collection aggregation
    - Create outstanding amount calculations
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ] 6.5 Write property test for dashboard metrics accuracy
    - **Property 10: Dashboard Metrics Accuracy**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.5**

  - [ ] 6.6 Write property test for low stock detection
    - **Property 11: Low Stock Detection**
    - **Validates: Requirements 5.4**

- [ ] 7. Implement API controllers and routes
  - [ ] 7.1 Create Express application setup
    - Configure Express server with middleware
    - Add CORS, body parsing, and error handling
    - Set up request logging and validation
    - _Requirements: 1.3, 6.4, 7.4_

  - [ ] 7.2 Implement ClientController and routes
    - Create REST endpoints for client operations
    - Add request validation and error handling
    - Implement pagination and filtering
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ] 7.3 Implement StockController and routes
    - Create REST endpoints for stock operations
    - Add inventory management endpoints
    - Implement stock movement tracking
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ] 7.4 Implement BillController and routes
    - Create REST endpoints for bill operations
    - Add payment processing endpoints
    - Implement bill status management
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ] 7.5 Implement DashboardController and routes
    - Create dashboard metrics endpoints
    - Add report generation endpoints
    - Implement real-time data aggregation
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ] 7.6 Write property test for rate limiting and throttling
    - **Property 12: Rate Limiting and Throttling**
    - **Validates: Requirements 7.4**

- [ ] 8. Add middleware and error handling
  - [ ] 8.1 Implement global error handling middleware
    - Create centralized error response formatting
    - Add error logging and monitoring
    - Implement proper HTTP status code mapping
    - _Requirements: 1.4, 7.1, 7.2_

  - [ ] 8.2 Add request validation middleware
    - Implement Zod schema validation for all endpoints
    - Create custom validation error responses
    - Add request sanitization and security
    - _Requirements: 6.3, 7.1_

  - [ ] 8.3 Implement rate limiting middleware
    - Add API rate limiting with proper throttling
    - Create rate limit error responses
    - Implement per-endpoint rate limit configuration
    - _Requirements: 7.4_

- [ ] 9. Create database migrations and seed data
  - [ ] 9.1 Implement database migration system
    - Create migration runner with version tracking
    - Add rollback capabilities for migrations
    - Implement migration validation and testing
    - _Requirements: 1.1, 1.2_

  - [ ] 9.2 Create seed data for development and testing
    - Add sample clients, stock items, and bills
    - Create realistic test data generators
    - Implement data seeding scripts
    - _Requirements: 1.1_

- [ ] 10. Add integration testing and API documentation
  - [ ] 10.1 Write integration tests for API endpoints
    - Test complete API workflows with real database
    - Add error scenario testing
    - Test concurrent operation handling
    - _Requirements: 1.3, 6.2, 6.4_

  - [ ] 10.2 Create OpenAPI/Swagger documentation
    - Document all API endpoints with examples
    - Add request/response schema definitions
    - Create interactive API documentation
    - _Requirements: 6.4_

- [ ] 11. Final checkpoint - Ensure all tests pass and system integration
  - Ensure all tests pass, ask the user if questions arise.
  - Verify database file generation (.db, .db-shm, .db-wal)
  - Test complete system functionality end-to-end
  - _Requirements: 1.2, 1.5_