import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { DatabaseConnection, TransactionManager, initializeDatabaseSchema, closeDatabase } from '../../src/database';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';

/**
 * Feature: vyapar-backend, Property 2: Database Transaction Integrity
 * Validates: Requirements 1.4, 6.2, 7.2
 */

describe('Database Transaction Integrity Property Tests', () => {
  let db: DatabaseConnection;
  let transactionManager: TransactionManager;
  let testDbPath: string;

  beforeEach(async () => {
    // Create unique test database for each test
    testDbPath = path.join(__dirname, `test_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.db`);
    process.env.DATABASE_PATH = testDbPath;
    
    db = await initializeDatabaseSchema();
    transactionManager = new TransactionManager(db);
  });

  afterEach(async () => {
    await closeDatabase();
    try {
      await fs.unlink(testDbPath);
      await fs.unlink(`${testDbPath}-shm`).catch(() => {});
      await fs.unlink(`${testDbPath}-wal`).catch(() => {});
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  it('Property 2: Successful transactions should commit all operations', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 36 }),
            name: fc.string({ minLength: 1, maxLength: 100 }),
            phone: fc.string({ minLength: 10, maxLength: 15 }),
            clientType: fc.constantFrom('Retail', 'Wholesale', 'Other')
          }),
          { minLength: 1, maxLength: 5 }
        ),
        async (clientsData) => {
          // Arrange: Generate unique IDs and phones to avoid conflicts
          const clients = clientsData.map((client, index) => ({
            ...client,
            id: uuidv4(),
            phone: `${Date.now()}${index}${Math.random().toString().substr(2, 6)}`
          }));

          // Act: Execute transaction with multiple client insertions
          const result = await transactionManager.executeTransaction(async (connection) => {
            const insertedIds: string[] = [];
            
            for (const client of clients) {
              await connection.run(
                'INSERT INTO clients (id, name, phone, client_type) VALUES (?, ?, ?, ?)',
                [client.id, client.name, client.phone, client.clientType]
              );
              insertedIds.push(client.id);
            }
            
            return insertedIds;
          });

          // Assert: All clients should be inserted and committed
          expect(result).toHaveLength(clients.length);
          
          for (const client of clients) {
            const dbClient = await db.get(
              'SELECT * FROM clients WHERE id = ?',
              [client.id]
            );
            expect(dbClient).toBeDefined();
            expect(dbClient.name).toBe(client.name);
            expect(dbClient.phone).toBe(client.phone);
            expect(dbClient.client_type).toBe(client.clientType);
          }
        }
      ),
      { numRuns: 10 }
    );
  });

  it('Property 2: Failed transactions should rollback all operations', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          validClients: fc.array(
            fc.record({
              id: fc.string({ minLength: 1, maxLength: 36 }).filter(s => s.trim().length > 0),
              name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              phone: fc.string({ minLength: 10, maxLength: 15 }).filter(s => /^\d+$/.test(s)),
              clientType: fc.constantFrom('Retail', 'Wholesale', 'Other')
            }),
            { minLength: 2, maxLength: 4 } // Ensure we have at least 2 clients
          )
        }),
        async ({ validClients }) => {
          // Arrange: Generate unique data and ensure failure point is within bounds
          const clients = validClients.map((client, index) => ({
            ...client,
            id: uuidv4(),
            phone: `${Date.now()}${index}${Math.random().toString().substr(2, 6)}`
          }));
          
          const failurePoint = Math.floor(clients.length / 2); // Fail in the middle

          // Get initial client count
          const initialCount = await db.get('SELECT COUNT(*) as count FROM clients');
          const initialClientCount = initialCount.count;

          // Act & Assert: Execute transaction that should fail
          await expect(
            transactionManager.executeTransaction(async (connection) => {
              for (let i = 0; i < clients.length; i++) {
                const client = clients[i];
                
                // Inject failure at specified point
                if (i === failurePoint) {
                  throw new Error('Simulated transaction failure');
                }
                
                // Insert valid client
                await connection.run(
                  'INSERT INTO clients (id, name, phone, client_type) VALUES (?, ?, ?, ?)',
                  [client.id, client.name, client.phone, client.clientType]
                );
              }
              
              return 'success';
            })
          ).rejects.toThrow('Simulated transaction failure');

          // Assert: No clients should be committed due to rollback
          const finalCount = await db.get('SELECT COUNT(*) as count FROM clients');
          expect(finalCount.count).toBe(initialClientCount);

          // Assert: None of the clients from the failed transaction should exist
          for (const client of clients) {
            const dbClient = await db.get(
              'SELECT * FROM clients WHERE id = ?',
              [client.id]
            );
            expect(dbClient).toBeUndefined();
          }
        }
      ),
      { numRuns: 10 }
    );
  });

  it('Property 2: Nested transactions should maintain consistency', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          clientData: fc.record({
            id: fc.string({ minLength: 1, maxLength: 36 }).filter(s => s.trim().length > 0),
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            phone: fc.string({ minLength: 10, maxLength: 15 }).filter(s => /^\d+$/.test(s)),
            clientType: fc.constantFrom('Retail', 'Wholesale', 'Other')
          }),
          stockData: fc.record({
            id: fc.string({ minLength: 1, maxLength: 36 }),
            name: fc.string({ minLength: 1, maxLength: 100 }),
            sku: fc.string({ minLength: 1, maxLength: 50 }),
            quantity: fc.integer({ min: 0, max: 1000 }),
            costPrice: fc.integer({ min: 1, max: 1000 }), // Use integer instead of float
            sellingPrice: fc.integer({ min: 1, max: 1000 }), // Use integer instead of float
            unit: fc.constantFrom('pcs', 'kg', 'ltr', 'box')
          }),
          shouldFail: fc.boolean()
        }),
        async ({ clientData, stockData, shouldFail }) => {
          // Arrange: Generate unique data
          const client = {
            ...clientData,
            id: uuidv4(),
            phone: `${Date.now()}${Math.random().toString().substr(2, 8)}`
          };
          
          const stock = {
            ...stockData,
            id: uuidv4(),
            sku: `SKU_${Date.now()}_${Math.random().toString().substr(2, 6)}`
          };

          // Get initial counts
          const initialClientCount = (await db.get('SELECT COUNT(*) as count FROM clients')).count;
          const initialStockCount = (await db.get('SELECT COUNT(*) as count FROM stock_items')).count;

          if (shouldFail) {
            // Act & Assert: Execute transaction that should fail
            await expect(
              transactionManager.executeTransaction(async (connection) => {
                // Insert client
                await connection.run(
                  'INSERT INTO clients (id, name, phone, client_type) VALUES (?, ?, ?, ?)',
                  [client.id, client.name, client.phone, client.clientType]
                );
                
                // Insert stock item
                await connection.run(
                  'INSERT INTO stock_items (id, name, sku, quantity, cost_price, selling_price, unit) VALUES (?, ?, ?, ?, ?, ?, ?)',
                  [stock.id, stock.name, stock.sku, stock.quantity, stock.costPrice, stock.sellingPrice, stock.unit]
                );
                
                // Simulate failure
                throw new Error('Simulated nested transaction failure');
              })
            ).rejects.toThrow('Simulated nested transaction failure');

            // Assert: Both operations should be rolled back
            const finalClientCount = (await db.get('SELECT COUNT(*) as count FROM clients')).count;
            const finalStockCount = (await db.get('SELECT COUNT(*) as count FROM stock_items')).count;
            
            expect(finalClientCount).toBe(initialClientCount);
            expect(finalStockCount).toBe(initialStockCount);
            
            // Verify specific records don't exist
            const dbClient = await db.get('SELECT * FROM clients WHERE id = ?', [client.id]);
            const dbStock = await db.get('SELECT * FROM stock_items WHERE id = ?', [stock.id]);
            expect(dbClient).toBeUndefined();
            expect(dbStock).toBeUndefined();
            
          } else {
            // Act: Execute successful transaction
            await transactionManager.executeTransaction(async (connection) => {
              // Insert client
              await connection.run(
                'INSERT INTO clients (id, name, phone, client_type) VALUES (?, ?, ?, ?)',
                [client.id, client.name, client.phone, client.clientType]
              );
              
              // Insert stock item
              await connection.run(
                'INSERT INTO stock_items (id, name, sku, quantity, cost_price, selling_price, unit) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [stock.id, stock.name, stock.sku, stock.quantity, stock.costPrice, stock.sellingPrice, stock.unit]
              );
            });

            // Assert: Both operations should be committed
            const finalClientCount = (await db.get('SELECT COUNT(*) as count FROM clients')).count;
            const finalStockCount = (await db.get('SELECT COUNT(*) as count FROM stock_items')).count;
            
            expect(finalClientCount).toBe(initialClientCount + 1);
            expect(finalStockCount).toBe(initialStockCount + 1);
            
            // Verify specific records exist
            const dbClient = await db.get('SELECT * FROM clients WHERE id = ?', [client.id]);
            const dbStock = await db.get('SELECT * FROM stock_items WHERE id = ?', [stock.id]);
            expect(dbClient).toBeDefined();
            expect(dbStock).toBeDefined();
            expect(dbClient.name).toBe(client.name);
            expect(dbStock.name).toBe(stock.name);
          }
        }
      ),
      { numRuns: 10 }
    );
  });
});