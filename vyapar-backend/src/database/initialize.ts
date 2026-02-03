import { DatabaseConnection, initializeDatabase } from './connection';
import { DatabaseMigrator } from './migrator';

export async function initializeDatabaseSchema(): Promise<DatabaseConnection> {
  try {
    console.log('Initializing database...');
    
    // Connect to database
    const db = await initializeDatabase();
    
    // Run migrations
    const migrator = new DatabaseMigrator(db);
    await migrator.runMigrations();
    
    console.log('Database initialization completed successfully');
    return db;
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
}

export async function verifyDatabaseSchema(db: DatabaseConnection): Promise<boolean> {
  try {
    // Check if all required tables exist
    const requiredTables = [
      'clients',
      'stock_items', 
      'bills',
      'bill_line_items',
      'payments',
      'stock_movements',
      'migrations'
    ];

    for (const tableName of requiredTables) {
      const result = await db.get(
        "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
        [tableName]
      );
      
      if (!result) {
        console.error(`Required table '${tableName}' not found`);
        return false;
      }
    }

    // Verify foreign key constraints are enabled
    const fkResult = await db.get('PRAGMA foreign_keys');
    if (!fkResult || fkResult.foreign_keys !== 1) {
      console.error('Foreign key constraints are not enabled');
      return false;
    }

    // Verify WAL mode is enabled
    const walResult = await db.get('PRAGMA journal_mode');
    if (!walResult || walResult.journal_mode !== 'wal') {
      console.error('WAL mode is not enabled');
      return false;
    }

    console.log('Database schema verification passed');
    return true;
  } catch (error) {
    console.error('Database schema verification failed:', error);
    return false;
  }
}