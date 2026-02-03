import { beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// Test database file paths
const TEST_DB_PATH = path.join(__dirname, '../test.db');
const TEST_DB_SHM_PATH = `${TEST_DB_PATH}-shm`;
const TEST_DB_WAL_PATH = `${TEST_DB_PATH}-wal`;

// Clean up test database files before and after each test
beforeEach(() => {
  cleanupTestDatabase();
});

afterEach(() => {
  cleanupTestDatabase();
});

function cleanupTestDatabase(): void {
  const filesToClean = [TEST_DB_PATH, TEST_DB_SHM_PATH, TEST_DB_WAL_PATH];
  
  filesToClean.forEach(filePath => {
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (error) {
        // Ignore cleanup errors in tests
        console.warn(`Failed to cleanup test database file: ${filePath}`);
      }
    }
  });
}