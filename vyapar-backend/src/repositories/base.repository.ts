import { DatabaseConnection, TransactionManager } from '../database/connection';
import { PaginationParams, PaginatedResponseDto } from '../models/dtos';

export interface BaseRepository<T, CreateDto, UpdateDto, Filters extends PaginationParams> {
  create(data: CreateDto): Promise<T>;
  findById(id: string): Promise<T | null>;
  findAll(filters: Filters): Promise<PaginatedResponseDto<T>>;
  update(id: string, data: UpdateDto): Promise<T>;
  delete(id: string): Promise<void>;
  exists(id: string): Promise<boolean>;
}

export interface PaginationResult<T> {
  data: T[];
  total: number;
}

export abstract class AbstractBaseRepository<T, CreateDto, UpdateDto, Filters extends PaginationParams> 
  implements BaseRepository<T, CreateDto, UpdateDto, Filters> {
  
  protected db: DatabaseConnection;
  protected transactionManager: TransactionManager;
  protected tableName: string;

  constructor(db: DatabaseConnection, tableName: string) {
    this.db = db;
    this.transactionManager = new TransactionManager(db);
    this.tableName = tableName;
  }

  abstract create(data: CreateDto): Promise<T>;
  abstract findById(id: string): Promise<T | null>;
  abstract update(id: string, data: UpdateDto): Promise<T>;

  async findAll(filters: Filters): Promise<PaginatedResponseDto<T>> {
    const { page = 1, limit = 10, ...otherFilters } = filters;
    const offset = (page - 1) * limit;

    // Build WHERE clause from filters
    const whereConditions: string[] = [];
    const params: any[] = [];
    
    Object.entries(otherFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        whereConditions.push(`${key} LIKE ?`);
        params.push(`%${value}%`);
      }
    });

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM ${this.tableName} ${whereClause}`;
    const countResult = await this.db.get(countQuery, params);
    const total = countResult?.total || 0;

    // Get paginated data
    const dataQuery = `SELECT * FROM ${this.tableName} ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    const data = await this.db.all(dataQuery, [...params, limit, offset]);

    return {
      data: data as T[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    };
  }

  async delete(id: string): Promise<void> {
    const query = `DELETE FROM ${this.tableName} WHERE id = ?`;
    await this.db.run(query, [id]);
  }

  async exists(id: string): Promise<boolean> {
    const query = `SELECT 1 FROM ${this.tableName} WHERE id = ? LIMIT 1`;
    const result = await this.db.get(query, [id]);
    return !!result;
  }

  protected async runInTransaction<R>(callback: (db: DatabaseConnection) => Promise<R>): Promise<R> {
    return this.transactionManager.executeTransaction(callback);
  }

  protected buildUpdateQuery(data: Partial<UpdateDto>, id: string): { query: string; params: any[] } {
    // Map camelCase DTO fields to snake_case database columns
    const fieldMapping: Record<string, string> = {
      'name': 'name',
      'phone': 'phone', 
      'email': 'email',
      'address': 'address',
      'gstNumber': 'gst_number',
      'clientType': 'client_type',
      'creditLimit': 'credit_limit'
    };

    const updates: string[] = [];
    const values: any[] = [];

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        const dbColumn = fieldMapping[key] || key;
        updates.push(`${dbColumn} = ?`);
        values.push(value);
      }
    });

    if (updates.length === 0) {
      throw new Error('No fields to update');
    }

    const query = `UPDATE ${this.tableName} SET ${updates.join(', ')}, updated_at = datetime('now') WHERE id = ?`;
    const params = [...values, id];

    return { query, params };
  }
}