#!/usr/bin/env tsx

/**
 * Database migration script
 * Usage: npm run db:migrate
 */

import { initializeDatabaseSchema } from './initialize';
import { closeDatabase } from './connection';

async function main() {
  try {
    await initializeDatabaseSchema();
    console.log('Migration completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await closeDatabase();
  }
}

if (require.main === module) {
  main();
}