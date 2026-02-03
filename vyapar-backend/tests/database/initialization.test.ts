import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { DatabaseConnection, initializeDatabaseSchema, verifyDatabaseSchema, closeDatabase } from '../../src/database';
import fs from 'fs/promises';
import path from 'path';

/**
 * Feature: vyapar-backend, Property 1: API Request Processing Consistency
 * Validates: Requirements 1.3, 6.4, 7.1
 */

describe('Database Initialization Property Tests', () => {
  let testDbPath: string;

  beforeEach(async () => {
    // Create unique test database for each test
    testDbPath = path.join(__dirname, `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.db`);
    process.env.DATABASE_PATH = testDbPath;
  });

  afterEach(async () => {
    // Clean up test database files
    await closeDatabase();
    try {
      await fs.unlink(testDbPath);
      await fs.unlink(`${testDbPath}-shm`).catch(() => {});
      await fs.unlink(`${testDbPath}-wal`).catch(() => {});
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  it('Property 1: Database initialization should always create required files and schema', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // Generate different database configurations
          verbose: fc.boolean(),
          testSuffix: fc.string({ minLength: 1, maxLength: 10 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s))
        }),
        async (config) => {
          // Arrange: Set up test database path with unique suffix
          const uniqueDbPath = `${testDbPath}_${config.testSuffix}`;
          process.env.DATABASE_PATH = uniqueDbPath;
          
          // Act: Initialize database
          const db = await initializeDatabaseSchema();
          
          // Assert: Verify database files are created
          const dbExists = await fs.access(uniqueDbPath).then(() => true).catch(() => false);
          expect(dbExists).toBe(true);
          
          // Assert: Verify schema is properly initialized
          const schemaValid = await verifyDatabaseSchema(db);
          expect(schemaValid).toBe(true);
          
          // Assert: Verify all required tables exist
          const requiredTables = [
            'clients', 'stock_items', 'bills', 
            'bill_line_items', 'payments', 'stock_movements', 'migrations'
          ];
          
          for (const tableName of requiredTables) {
            const tableExists = await db.get(
              "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
              [tableName]
            );
            expect(tableExists).toBeDefined();
            expect(tableExists.name).toBe(tableName);
          }
          
          // Assert: Verify foreign keys are enabled
          const fkResult = await db.get('PRAGMA foreign_keys');
          expect(fkResult.foreign_keys).toBe(1);
          
          // Assert: Verify WAL mode is enabled
          const walResult = await db.get('PRAGMA journal_mode');
          expect(walResult.journal_mode).toBe('wal');
          
          // Cleanup for this iteration
          await closeDatabase();
          await fs.unlink(uniqueDbPath).catch(() => {});
          await fs.unlink(`${uniqueDbPath}-shm`).catch(() => {});
          await fs.unlink(`${uniqueDbPath}-wal`).catch(() => {});
        }
      ),
      { numRuns: 10 } // Run 10 iterations to test consistency
    );
  });

  it('Property 1: Database initialization should be idempotent', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 2, max: 5 }), // Number of initialization attempts
        async (initCount) => {
          // Act: Initialize database multiple times
          let db: DatabaseConnection | null = null;
          
          for (let i = 0; i < initCount; i++) {
            db = await initializeDatabaseSchema();
            
            // Assert: Each initialization should succeed
            const schemaValid = await verifyDatabaseSchema(db);
            expect(schemaValid).toBe(true);
          }
          
          // Assert: Final state should be consistent
          expect(db).toBeDefined();
          const finalSchemaValid = await verifyDatabaseSchema(db!);
          expect(finalSchemaValid).toBe(true);
          
          // Assert: Migration table should show only one execution of each migration
          const migrations = await db!.all('SELECT * FROM migrations ORDER BY id');
          const migrationIds = migrations.map(m => m.id);
          const uniqueIds = [...new Set(migrationIds)];
          expect(migrationIds).toEqual(uniqueIds); // No duplicate migrations
        }
      ),
      { numRuns: 5 }
    );
  });

  it('Property 1: Database should handle concurrent initialization attempts gracefully', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 2, max: 4 }), // Number of concurrent attempts
        async (concurrentCount) => {
          // Act: Attempt concurrent database initialization with separate database instances
          const initPromises = Array.from({ length: concurrentCount }, (_, index) => {
            const uniquePath = `${testDbPath}_concurrent_${index}`;
            process.env.DATABASE_PATH = uniquePath;
            return initializeDatabaseSchema();
          });
          
          // Assert: All concurrent initializations should succeed
          const results = await Promise.all(initPromises);
          
          for (const db of results) {
            expect(db).toBeDefined();
            const schemaValid = await verifyDatabaseSchema(db);
            expect(schemaValid).toBe(true);
          }
          
          // Assert: Each database should have proper migration records
          for (let i = 0; i < results.length; i++) {
            const db = results[i];
            const migrations = await db.all('SELECT * FROM migrations ORDER BY id');
            expect(migrations.length).toBeGreaterThan(0);
            
            // Verify no duplicate migrations were executed
            const migrationIds = migrations.map(m => m.id);
            const uniqueIds = [...new Set(migrationIds)];
            expect(migrationIds).toEqual(uniqueIds);
          }
          
          // Cleanup concurrent databases
          await closeDatabase();
          for (let i = 0; i < concurrentCount; i++) {
            const uniquePath = `${testDbPath}_concurrent_${i}`;
            await fs.unlink(uniquePath).catch(() => {});
            await fs.unlink(`${uniquePath}-shm`).catch(() => {});
            await fs.unlink(`${uniquePath}-wal`).catch(() => {});
          }
        }
      ),
      { numRuns: 3 }
    );
  });
});