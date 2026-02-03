import { DatabaseConnection } from './connection';
import fs from 'fs/promises';
import path from 'path';

export interface Migration {
  id: number;
  name: string;
  filename: string;
  sql: string;
}

export class DatabaseMigrator {
  private connection: DatabaseConnection;
  private migrationsPath: string;

  constructor(connection: DatabaseConnection, migrationsPath?: string) {
    this.connection = connection;
    this.migrationsPath = migrationsPath || path.join(__dirname, 'migrations');
  }

  async initializeMigrationsTable(): Promise<void> {
    const sql = `
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        filename TEXT NOT NULL,
        executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await this.connection.run(sql);
  }

  async getExecutedMigrations(): Promise<Migration[]> {
    const sql = 'SELECT * FROM migrations ORDER BY id';
    return await this.connection.all<Migration>(sql);
  }

  async getMigrationFiles(): Promise<Migration[]> {
    try {
      const files = await fs.readdir(this.migrationsPath);
      const migrationFiles = files
        .filter(file => file.endsWith('.sql'))
        .sort();

      const migrations: Migration[] = [];
      
      for (const filename of migrationFiles) {
        const match = filename.match(/^(\d+)_(.+)\.sql$/);
        if (match && match[1] && match[2]) {
          const id = parseInt(match[1], 10);
          const name = match[2].replace(/_/g, ' ');
          const filePath = path.join(this.migrationsPath, filename);
          const sql = await fs.readFile(filePath, 'utf-8');
          
          migrations.push({
            id,
            name,
            filename,
            sql,
          });
        }
      }

      return migrations;
    } catch (error) {
      throw new Error(`Failed to read migration files: ${error}`);
    }
  }

  async getPendingMigrations(): Promise<Migration[]> {
    const [allMigrations, executedMigrations] = await Promise.all([
      this.getMigrationFiles(),
      this.getExecutedMigrations(),
    ]);

    const executedIds = new Set(executedMigrations.map(m => m.id));
    return allMigrations.filter(m => !executedIds.has(m.id));
  }

  async executeMigration(migration: Migration): Promise<void> {
    try {
      // Check if migration is already executed (for concurrent safety)
      const existing = await this.connection.get(
        'SELECT id FROM migrations WHERE id = ?',
        [migration.id]
      );
      
      if (existing) {
        console.log(`Migration ${migration.id}_${migration.filename} already executed, skipping`);
        return;
      }

      // Execute the migration SQL
      const statements = migration.sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      for (const statement of statements) {
        await this.connection.run(statement);
      }

      // Record the migration as executed (use INSERT OR IGNORE for concurrent safety)
      const sql = `
        INSERT OR IGNORE INTO migrations (id, name, filename)
        VALUES (?, ?, ?)
      `;
      await this.connection.run(sql, [migration.id, migration.name, migration.filename]);

      console.log(`Migration ${migration.id}_${migration.filename} executed successfully`);
    } catch (error) {
      throw new Error(`Failed to execute migration ${migration.filename}: ${error}`);
    }
  }

  async runMigrations(): Promise<void> {
    await this.initializeMigrationsTable();
    
    const pendingMigrations = await this.getPendingMigrations();
    
    if (pendingMigrations.length === 0) {
      console.log('No pending migrations');
      return;
    }

    console.log(`Running ${pendingMigrations.length} pending migrations...`);
    
    for (const migration of pendingMigrations) {
      await this.executeMigration(migration);
    }

    console.log('All migrations completed successfully');
  }

  async rollbackMigration(migrationId: number): Promise<void> {
    // Note: This is a basic implementation. In production, you'd want
    // to have rollback SQL scripts for each migration
    const sql = 'DELETE FROM migrations WHERE id = ?';
    await this.connection.run(sql, [migrationId]);
    console.log(`Migration ${migrationId} rolled back from migrations table`);
    console.log('Warning: This only removes the migration record. Manual rollback of schema changes may be required.');
  }
}