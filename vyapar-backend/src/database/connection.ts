import sqlite3 from 'sqlite3';
import path from 'path';

export interface DatabaseConfig {
  filename: string;
  mode?: number;
  verbose?: boolean;
}

export class DatabaseConnection {
  private db: sqlite3.Database | null = null;
  private config: DatabaseConfig;

  constructor(config: DatabaseConfig) {
    this.config = {
      mode: sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
      verbose: false,
      ...config,
    };
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const dbPath = path.resolve(this.config.filename);
      
      this.db = new sqlite3.Database(
        dbPath,
        this.config.mode!,
        (err) => {
          if (err) {
            reject(new Error(`Failed to connect to database: ${err.message}`));
          } else {
            if (this.config.verbose) {
              console.log(`Connected to SQLite database at ${dbPath}`);
            }
            // Enable foreign key constraints
            this.db!.run('PRAGMA foreign_keys = ON');
            // Enable WAL mode for better concurrency
            this.db!.run('PRAGMA journal_mode = WAL');
            resolve();
          }
        }
      );
    });
  }

  async disconnect(): Promise<void> {
    if (!this.db) {
      return;
    }

    return new Promise((resolve, reject) => {
      this.db!.close((err) => {
        if (err) {
          reject(new Error(`Failed to close database: ${err.message}`));
        } else {
          this.db = null;
          if (this.config.verbose) {
            console.log('Database connection closed');
          }
          resolve();
        }
      });
    });
  }

  getDatabase(): sqlite3.Database {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  async run(sql: string, params: any[] = []): Promise<sqlite3.RunResult> {
    if (!this.db) {
      throw new Error('Database not connected');
    }

    return new Promise((resolve, reject) => {
      this.db!.run(sql, params, function(err) {
        if (err) {
          reject(new Error(`SQL execution failed: ${err.message}`));
        } else {
          resolve(this);
        }
      });
    });
  }

  async get<T = any>(sql: string, params: any[] = []): Promise<T | undefined> {
    if (!this.db) {
      throw new Error('Database not connected');
    }

    return new Promise((resolve, reject) => {
      this.db!.get(sql, params, (err, row) => {
        if (err) {
          reject(new Error(`SQL query failed: ${err.message}`));
        } else {
          resolve(row as T);
        }
      });
    });
  }

  async all<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    if (!this.db) {
      throw new Error('Database not connected');
    }

    return new Promise((resolve, reject) => {
      this.db!.all(sql, params, (err, rows) => {
        if (err) {
          reject(new Error(`SQL query failed: ${err.message}`));
        } else {
          resolve(rows as T[]);
        }
      });
    });
  }
}

export class TransactionManager {
  private connection: DatabaseConnection;

  constructor(connection: DatabaseConnection) {
    this.connection = connection;
  }

  async executeTransaction<T>(
    operations: (connection: DatabaseConnection) => Promise<T>
  ): Promise<T> {
    await this.connection.run('BEGIN TRANSACTION');
    
    try {
      const result = await operations(this.connection);
      await this.connection.run('COMMIT');
      return result;
    } catch (error) {
      await this.connection.run('ROLLBACK');
      throw error;
    }
  }
}

// Singleton database instance
let dbInstance: DatabaseConnection | null = null;

export function getDatabaseInstance(): DatabaseConnection {
  if (!dbInstance) {
    const dbPath = process.env['DATABASE_PATH'] || 'vyapar.db';
    dbInstance = new DatabaseConnection({
      filename: dbPath,
      verbose: process.env['NODE_ENV'] === 'development',
    });
  }
  return dbInstance;
}

export async function initializeDatabase(): Promise<DatabaseConnection> {
  const db = getDatabaseInstance();
  await db.connect();
  return db;
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.disconnect();
    dbInstance = null;
  }
}