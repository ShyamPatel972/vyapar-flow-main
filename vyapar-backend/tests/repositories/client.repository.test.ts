import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { DatabaseConnection } from '../../src/database/connection';
import { initializeDatabaseSchema } from '../../src/database/initialize';
import { ClientRepository } from '../../src/repositories/client.repository';
import { CreateClientDto, UpdateClientDto, ClientFilters } from '../../src/models/dtos';
import { ClientType } from '../../src/models/entities';

describe('ClientRepository', () => {
  let db: DatabaseConnection;
  let clientRepository: ClientRepository;
  let testDbPath: string;

  beforeEach(async () => {
    // Create a unique test database for each test
    testDbPath = `tests/database/test_client_${Date.now()}_${Math.random().toString(36).substring(7)}.db`;
    db = new DatabaseConnection({ filename: testDbPath });
    await db.connect();
    
    // Initialize database schema using the migrator
    const { DatabaseMigrator } = await import('../../src/database/migrator');
    const migrator = new DatabaseMigrator(db);
    await migrator.runMigrations();
    
    clientRepository = new ClientRepository(db);
  });

  afterEach(async () => {
    await db.disconnect();
  });

  describe('create', () => {
    it('should create a new client successfully', async () => {
      const clientData: CreateClientDto = {
        name: 'Test Client',
        phone: '1234567890',
        email: 'test@example.com',
        address: '123 Test Street',
        gstNumber: 'GST123456789',
        clientType: 'Retail' as ClientType,
        creditLimit: 10000
      };

      const client = await clientRepository.create(clientData);

      expect(client.id).toBeDefined();
      expect(client.name).toBe(clientData.name);
      expect(client.phone).toBe(clientData.phone);
      expect(client.email).toBe(clientData.email);
      expect(client.address).toBe(clientData.address);
      expect(client.gstNumber).toBe(clientData.gstNumber);
      expect(client.clientType).toBe(clientData.clientType);
      expect(client.creditLimit).toBe(clientData.creditLimit);
      expect(client.createdAt).toBeInstanceOf(Date);
      expect(client.updatedAt).toBeInstanceOf(Date);
    });

    it('should create a client with minimal required fields', async () => {
      const clientData: CreateClientDto = {
        name: 'Minimal Client',
        phone: '9876543210',
        clientType: 'Wholesale' as ClientType
      };

      const client = await clientRepository.create(clientData);

      expect(client.id).toBeDefined();
      expect(client.name).toBe(clientData.name);
      expect(client.phone).toBe(clientData.phone);
      expect(client.clientType).toBe(clientData.clientType);
      expect(client.email).toBeUndefined();
      expect(client.address).toBeUndefined();
      expect(client.gstNumber).toBeUndefined();
      expect(client.creditLimit).toBeUndefined();
    });

    it('should throw error for duplicate phone number', async () => {
      const clientData: CreateClientDto = {
        name: 'First Client',
        phone: '1111111111',
        clientType: 'Retail' as ClientType
      };

      await clientRepository.create(clientData);

      const duplicateData: CreateClientDto = {
        name: 'Second Client',
        phone: '1111111111',
        clientType: 'Wholesale' as ClientType
      };

      await expect(clientRepository.create(duplicateData))
        .rejects.toThrow('Client with phone 1111111111 already exists');
    });

    it('should throw error for duplicate GST number', async () => {
      const clientData: CreateClientDto = {
        name: 'First Client',
        phone: '2222222222',
        gstNumber: 'GST111111111',
        clientType: 'Retail' as ClientType
      };

      await clientRepository.create(clientData);

      const duplicateData: CreateClientDto = {
        name: 'Second Client',
        phone: '3333333333',
        gstNumber: 'GST111111111',
        clientType: 'Wholesale' as ClientType
      };

      await expect(clientRepository.create(duplicateData))
        .rejects.toThrow('Client with GST number GST111111111 already exists');
    });
  });

  describe('findById', () => {
    it('should find client by id', async () => {
      const clientData: CreateClientDto = {
        name: 'Find Test Client',
        phone: '4444444444',
        clientType: 'Other' as ClientType
      };

      const created = await clientRepository.create(clientData);
      const found = await clientRepository.findById(created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.name).toBe(clientData.name);
    });

    it('should return null for non-existent id', async () => {
      const found = await clientRepository.findById('non-existent-id');
      expect(found).toBeNull();
    });
  });

  describe('findByPhone', () => {
    it('should find client by phone number', async () => {
      const clientData: CreateClientDto = {
        name: 'Phone Test Client',
        phone: '5555555555',
        clientType: 'Retail' as ClientType
      };

      await clientRepository.create(clientData);
      const found = await clientRepository.findByPhone('5555555555');

      expect(found).not.toBeNull();
      expect(found!.phone).toBe('5555555555');
      expect(found!.name).toBe(clientData.name);
    });

    it('should return null for non-existent phone', async () => {
      const found = await clientRepository.findByPhone('9999999999');
      expect(found).toBeNull();
    });
  });

  describe('findByGstNumber', () => {
    it('should find client by GST number', async () => {
      const clientData: CreateClientDto = {
        name: 'GST Test Client',
        phone: '6666666666',
        gstNumber: 'GST999999999',
        clientType: 'Wholesale' as ClientType
      };

      await clientRepository.create(clientData);
      const found = await clientRepository.findByGstNumber('GST999999999');

      expect(found).not.toBeNull();
      expect(found!.gstNumber).toBe('GST999999999');
      expect(found!.name).toBe(clientData.name);
    });

    it('should return null for non-existent GST number', async () => {
      const found = await clientRepository.findByGstNumber('GST000000000');
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('should update client successfully', async () => {
      const clientData: CreateClientDto = {
        name: 'Update Test Client',
        phone: '7777777777',
        clientType: 'Retail' as ClientType
      };

      const created = await clientRepository.create(clientData);
      
      const updateData: UpdateClientDto = {
        name: 'Updated Client Name',
        email: 'updated@example.com',
        creditLimit: 15000
      };

      const updated = await clientRepository.update(created.id, updateData);

      expect(updated.name).toBe(updateData.name);
      expect(updated.email).toBe(updateData.email);
      expect(updated.creditLimit).toBe(updateData.creditLimit);
      expect(updated.phone).toBe(clientData.phone); // Should remain unchanged
    });

    it('should throw error when updating to duplicate phone', async () => {
      const client1Data: CreateClientDto = {
        name: 'Client 1',
        phone: '8888888888',
        clientType: 'Retail' as ClientType
      };

      const client2Data: CreateClientDto = {
        name: 'Client 2',
        phone: '9999999999',
        clientType: 'Wholesale' as ClientType
      };

      const client1 = await clientRepository.create(client1Data);
      await clientRepository.create(client2Data);

      await expect(clientRepository.update(client1.id, { phone: '9999999999' }))
        .rejects.toThrow('Client with phone 9999999999 already exists');
    });

    it('should throw error for non-existent client', async () => {
      await expect(clientRepository.update('non-existent-id', { name: 'New Name' }))
        .rejects.toThrow('Client with id non-existent-id not found');
    });
  });

  describe('findAll with filters', () => {
    beforeEach(async () => {
      // Create test clients
      const clients: CreateClientDto[] = [
        {
          name: 'Alice Johnson',
          phone: '1111111111',
          email: 'alice@example.com',
          clientType: 'Retail' as ClientType,
          creditLimit: 5000
        },
        {
          name: 'Bob Smith',
          phone: '2222222222',
          email: 'bob@example.com',
          clientType: 'Wholesale' as ClientType,
          creditLimit: 10000
        },
        {
          name: 'Charlie Brown',
          phone: '3333333333',
          clientType: 'Other' as ClientType
        }
      ];

      for (const clientData of clients) {
        await clientRepository.create(clientData);
      }
    });

    it('should return paginated results', async () => {
      const filters: ClientFilters = { page: 1, limit: 2 };
      const result = await clientRepository.findAll(filters);

      expect(result.data).toHaveLength(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(2);
      expect(result.pagination.total).toBe(3);
      expect(result.pagination.totalPages).toBe(2);
      expect(result.pagination.hasNext).toBe(true);
      expect(result.pagination.hasPrev).toBe(false);
    });

    it('should filter by search term', async () => {
      const filters: ClientFilters = { search: 'Alice' };
      const result = await clientRepository.findAll(filters);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('Alice Johnson');
    });

    it('should filter by client type', async () => {
      const filters: ClientFilters = { clientType: 'Wholesale' as ClientType };
      const result = await clientRepository.findAll(filters);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('Bob Smith');
      expect(result.data[0].clientType).toBe('Wholesale');
    });

    it('should include outstanding amounts in results', async () => {
      const result = await clientRepository.findAll({});

      expect(result.data).toHaveLength(3);
      result.data.forEach(client => {
        expect(client.outstandingAmount).toBeDefined();
        expect(typeof client.outstandingAmount).toBe('number');
        expect(client.outstandingAmount).toBe(0); // No bills created yet
      });
    });
  });

  describe('calculateOutstandingAmount', () => {
    it('should return 0 for client with no bills', async () => {
      const clientData: CreateClientDto = {
        name: 'No Bills Client',
        phone: '1010101010',
        clientType: 'Retail' as ClientType
      };

      const client = await clientRepository.create(clientData);
      const outstanding = await clientRepository.calculateOutstandingAmount(client.id);

      expect(outstanding).toBe(0);
    });

    it('should return 0 for non-existent client', async () => {
      const outstanding = await clientRepository.calculateOutstandingAmount('non-existent-id');
      expect(outstanding).toBe(0);
    });
  });

  describe('delete', () => {
    it('should delete client with no bills', async () => {
      const clientData: CreateClientDto = {
        name: 'Delete Test Client',
        phone: '1212121212',
        clientType: 'Retail' as ClientType
      };

      const client = await clientRepository.create(clientData);
      
      await clientRepository.delete(client.id);
      
      const found = await clientRepository.findById(client.id);
      expect(found).toBeNull();
    });

    it('should prevent deletion of client with bills', async () => {
      const clientData: CreateClientDto = {
        name: 'Client with Bills',
        phone: '1313131313',
        clientType: 'Retail' as ClientType
      };

      const client = await clientRepository.create(clientData);

      // Create a bill for this client (simplified - just insert into bills table)
      await db.run(
        'INSERT INTO bills (id, bill_number, client_id, date, total_amount, total_paid, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ['bill-1', 'BILL-001', client.id, new Date().toISOString(), 1000, 0, 'Unpaid']
      );

      await expect(clientRepository.delete(client.id))
        .rejects.toThrow('Cannot delete client with existing bills');
    });
  });

  describe('exists', () => {
    it('should return true for existing client', async () => {
      const clientData: CreateClientDto = {
        name: 'Exists Test Client',
        phone: '1414141414',
        clientType: 'Retail' as ClientType
      };

      const client = await clientRepository.create(clientData);
      const exists = await clientRepository.exists(client.id);

      expect(exists).toBe(true);
    });

    it('should return false for non-existent client', async () => {
      const exists = await clientRepository.exists('non-existent-id');
      expect(exists).toBe(false);
    });
  });
});

/**
 * Feature: vyapar-backend, Property 3: Client Management Consistency
 * Validates: Requirements 2.1, 2.3, 2.4
 */
describe('Client Management Property Tests', () => {
  let db: DatabaseConnection;
  let clientRepository: ClientRepository;
  let testDbPath: string;

  beforeEach(async () => {
    // Create a unique test database for each test
    testDbPath = `tests/database/test_client_${Date.now()}_${Math.random().toString(36).substring(7)}.db`;
    db = new DatabaseConnection({ filename: testDbPath });
    await db.connect();
    
    // Initialize database schema using the migrator
    const { DatabaseMigrator } = await import('../../src/database/migrator');
    const migrator = new DatabaseMigrator(db);
    await migrator.runMigrations();
    
    clientRepository = new ClientRepository(db);
  });

  afterEach(async () => {
    await db.disconnect();
  });

  // Property-based test generators
  const clientTypeArb = fc.constantFrom('Retail', 'Wholesale', 'Other') as fc.Arbitrary<ClientType>;
  
  const validPhoneArb = fc.string({ minLength: 10, maxLength: 15 })
    .filter(s => /^[0-9]+$/.test(s));
  
  const validNameArb = fc.string({ minLength: 1, maxLength: 100 })
    .filter(s => s.trim().length > 0);
  
  const validEmailArb = fc.string({ minLength: 5, maxLength: 50 })
    .filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
  
  const validGstArb = fc.string({ minLength: 15, maxLength: 15 })
    .filter(s => /^[A-Z0-9]+$/.test(s));

  const createClientDtoArb = fc.record({
    name: validNameArb,
    phone: validPhoneArb,
    email: fc.option(validEmailArb, { nil: undefined }),
    address: fc.option(fc.string({ maxLength: 200 }), { nil: undefined }),
    gstNumber: fc.option(validGstArb, { nil: undefined }),
    clientType: clientTypeArb,
    creditLimit: fc.option(fc.float({ min: 0, max: 1000000 }), { nil: undefined })
  });

  const updateClientDtoArb = fc.record({
    name: fc.option(validNameArb, { nil: undefined }),
    phone: fc.option(validPhoneArb, { nil: undefined }),
    email: fc.option(validEmailArb, { nil: undefined }),
    address: fc.option(fc.string({ maxLength: 200 }), { nil: undefined }),
    gstNumber: fc.option(validGstArb, { nil: undefined }),
    clientType: fc.option(clientTypeArb, { nil: undefined }),
    creditLimit: fc.option(fc.float({ min: 0, max: 1000000 }), { nil: undefined })
  });

  it('Property 3: Client creation should maintain data integrity and validate required fields', async () => {
    await fc.assert(
      fc.asyncProperty(
        createClientDtoArb,
        async (clientData) => {
          // Act: Create client
          const createdClient = await clientRepository.create(clientData);
          
          // Assert: Client should be created with all required fields
          expect(createdClient.id).toBeDefined();
          expect(typeof createdClient.id).toBe('string');
          expect(createdClient.id.length).toBeGreaterThan(0);
          
          // Assert: Required fields are preserved
          expect(createdClient.name).toBe(clientData.name);
          expect(createdClient.phone).toBe(clientData.phone);
          expect(createdClient.clientType).toBe(clientData.clientType);
          
          // Assert: Optional fields are handled correctly
          expect(createdClient.email).toBe(clientData.email);
          expect(createdClient.address).toBe(clientData.address);
          expect(createdClient.gstNumber).toBe(clientData.gstNumber);
          expect(createdClient.creditLimit).toBe(clientData.creditLimit);
          
          // Assert: Timestamps are set
          expect(createdClient.createdAt).toBeInstanceOf(Date);
          expect(createdClient.updatedAt).toBeInstanceOf(Date);
          expect(createdClient.createdAt.getTime()).toBeLessThanOrEqual(Date.now());
          expect(createdClient.updatedAt.getTime()).toBeLessThanOrEqual(Date.now());
          
          // Assert: Client can be retrieved by ID
          const retrievedClient = await clientRepository.findById(createdClient.id);
          expect(retrievedClient).not.toBeNull();
          expect(retrievedClient!.id).toBe(createdClient.id);
          expect(retrievedClient!.name).toBe(clientData.name);
          expect(retrievedClient!.phone).toBe(clientData.phone);
        }
      ),
      { numRuns: 50 }
    );
  });

  it('Property 3: Client updates should modify existing entities and update timestamps', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.tuple(createClientDtoArb, updateClientDtoArb),
        async ([initialData, updateData]) => {
          // Arrange: Create initial client
          const createdClient = await clientRepository.create(initialData);
          const originalUpdatedAt = createdClient.updatedAt;
          
          // Wait a small amount to ensure timestamp difference
          await new Promise(resolve => setTimeout(resolve, 1));
          
          // Act: Update client
          const updatedClient = await clientRepository.update(createdClient.id, updateData);
          
          // Assert: Client ID remains unchanged
          expect(updatedClient.id).toBe(createdClient.id);
          
          // Assert: Updated fields are changed, non-updated fields remain the same
          expect(updatedClient.name).toBe(updateData.name ?? createdClient.name);
          expect(updatedClient.phone).toBe(updateData.phone ?? createdClient.phone);
          expect(updatedClient.email).toBe(updateData.email ?? createdClient.email);
          expect(updatedClient.address).toBe(updateData.address ?? createdClient.address);
          expect(updatedClient.gstNumber).toBe(updateData.gstNumber ?? createdClient.gstNumber);
          expect(updatedClient.clientType).toBe(updateData.clientType ?? createdClient.clientType);
          expect(updatedClient.creditLimit).toBe(updateData.creditLimit ?? createdClient.creditLimit);
          
          // Assert: Timestamps are updated correctly
          expect(updatedClient.createdAt).toEqual(createdClient.createdAt);
          expect(updatedClient.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
          
          // Assert: Updated client can be retrieved
          const retrievedClient = await clientRepository.findById(updatedClient.id);
          expect(retrievedClient).not.toBeNull();
          expect(retrievedClient!.updatedAt.getTime()).toBe(updatedClient.updatedAt.getTime());
        }
      ),
      { numRuns: 30 }
    );
  });

  it('Property 3: Client deletion should prevent deletion when bills exist', async () => {
    await fc.assert(
      fc.asyncProperty(
        createClientDtoArb,
        fc.float({ min: 100, max: 10000 }), // Bill amount
        async (clientData, billAmount) => {
          // Arrange: Create client
          const createdClient = await clientRepository.create(clientData);
          
          // Arrange: Create a bill for this client to prevent deletion
          await db.run(
            'INSERT INTO bills (id, bill_number, client_id, date, total_amount, total_paid, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              `bill-${Date.now()}-${Math.random().toString(36).substring(7)}`,
              `BILL-${Date.now()}`,
              createdClient.id,
              new Date().toISOString(),
              billAmount,
              0,
              'Unpaid'
            ]
          );
          
          // Act & Assert: Deletion should be prevented
          await expect(clientRepository.delete(createdClient.id))
            .rejects.toThrow('Cannot delete client with existing bills');
          
          // Assert: Client should still exist after failed deletion
          const clientStillExists = await clientRepository.findById(createdClient.id);
          expect(clientStillExists).not.toBeNull();
          expect(clientStillExists!.id).toBe(createdClient.id);
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 3: Client deletion should succeed when no bills exist', async () => {
    await fc.assert(
      fc.asyncProperty(
        createClientDtoArb,
        async (clientData) => {
          // Arrange: Create client
          const createdClient = await clientRepository.create(clientData);
          
          // Assert: Client exists before deletion
          const clientBeforeDeletion = await clientRepository.findById(createdClient.id);
          expect(clientBeforeDeletion).not.toBeNull();
          
          // Act: Delete client (should succeed as no bills exist)
          await clientRepository.delete(createdClient.id);
          
          // Assert: Client should no longer exist
          const clientAfterDeletion = await clientRepository.findById(createdClient.id);
          expect(clientAfterDeletion).toBeNull();
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 3: Duplicate phone numbers should be rejected consistently', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.tuple(createClientDtoArb, createClientDtoArb),
        async ([client1Data, client2Data]) => {
          // Arrange: Create first client
          await clientRepository.create(client1Data);
          
          // Arrange: Create second client data with same phone
          const duplicatePhoneData = { ...client2Data, phone: client1Data.phone };
          
          // Act & Assert: Second client creation should fail
          await expect(clientRepository.create(duplicatePhoneData))
            .rejects.toThrow(`Client with phone ${client1Data.phone} already exists`);
          
          // Assert: Only first client should exist
          const clientByPhone = await clientRepository.findByPhone(client1Data.phone);
          expect(clientByPhone).not.toBeNull();
          expect(clientByPhone!.name).toBe(client1Data.name);
        }
      ),
      { numRuns: 20 }
    );
  });

  it('Property 3: Duplicate GST numbers should be rejected consistently', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.tuple(
          createClientDtoArb.filter(data => data.gstNumber !== undefined),
          createClientDtoArb
        ),
        async ([client1Data, client2Data]) => {
          // Arrange: Create first client with GST number
          await clientRepository.create(client1Data);
          
          // Arrange: Create second client data with same GST number
          const duplicateGstData = { ...client2Data, gstNumber: client1Data.gstNumber };
          
          // Act & Assert: Second client creation should fail
          await expect(clientRepository.create(duplicateGstData))
            .rejects.toThrow(`Client with GST number ${client1Data.gstNumber} already exists`);
          
          // Assert: Only first client should exist with that GST number
          const clientByGst = await clientRepository.findByGstNumber(client1Data.gstNumber!);
          expect(clientByGst).not.toBeNull();
          expect(clientByGst!.name).toBe(client1Data.name);
        }
      ),
      { numRuns: 15 }
    );
  });
});