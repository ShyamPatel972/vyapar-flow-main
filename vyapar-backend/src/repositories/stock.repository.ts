import { v4 as uuidv4 } from 'uuid';
import { DatabaseConnection } from '../database/connection';
import { AbstractBaseRepository } from './base.repository';
import { StockItem } from '../models/entities';
import { CreateStockItemDto, UpdateStockItemDto, StockFilters } from '../models/dtos';

export interface IStockRepository {
  create(data: CreateStockItemDto): Promise<StockItem>;
  findById(id: string): Promise<StockItem | null>;
  findAll(filters: StockFilters): Promise<{ data: StockItem[]; pagination: any }>;
  update(id: string, data: UpdateStockItemDto): Promise<StockItem>;
  delete(id: string): Promise<void>;
  findBySku(sku: string): Promise<StockItem | null>;
  adjustQuantity(id: string, quantity: number, type: 'add' | 'subtract', notes?: string): Promise<StockItem>;
  getLowStockItems(): Promise<StockItem[]>;
  exists(id: string): Promise<boolean>;
}

export class StockRepository extends AbstractBaseRepository<StockItem, CreateStockItemDto, UpdateStockItemDto, StockFilters> 
  implements IStockRepository {

  constructor(db: DatabaseConnection) {
    super(db, 'stock_items');
  }

  async create(data: CreateStockItemDto): Promise<StockItem> {
    const id = uuidv4();
    const now = new Date().toISOString();

    const query = `
      INSERT INTO stock_items (
        id, name, quantity, price, category, description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      id,
      data.name,
      data.quantity,
      data.price,
      data.category || null,
      data.description || null,
      now,
      now
    ];

    await this.db.run(query, params);
    
    const created = await this.findById(id);
    if (!created) {
      throw new Error('Failed to create stock item');
    }

    return created;
  }

  async findById(id: string): Promise<StockItem | null> {
    const query = 'SELECT * FROM stock_items WHERE id = ?';
    const row = await this.db.get(query, [id]);
    
    if (!row) {
      return null;
    }

    return this.mapRowToStockItem(row);
  }

  override async findAll(filters: StockFilters): Promise<{ data: StockItem[]; pagination: any }> {
    const { page = 1, limit = 10, search, category, sortBy = 'created_at', sortOrder = 'desc' } = filters;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];

    if (search) {
      whereConditions.push('(name LIKE ? OR description LIKE ?)');
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern);
    }

    if (category) {
      whereConditions.push('category = ?');
      params.push(category);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Validate sortBy to prevent SQL injection
    const allowedSortFields = ['name', 'quantity', 'price', 'category', 'created_at', 'updated_at'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM stock_items ${whereClause}`;
    const countResult = await this.db.get(countQuery, params);
    const total = countResult?.total || 0;

    // Get paginated data
    const dataQuery = `
      SELECT * FROM stock_items 
      ${whereClause} 
      ORDER BY ${safeSortBy} ${safeSortOrder} 
      LIMIT ? OFFSET ?
    `;
    const rows = await this.db.all(dataQuery, [...params, limit, offset]);

    const stockItems = rows.map(row => this.mapRowToStockItem(row));

    return {
      data: stockItems,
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

  async update(id: string, data: UpdateStockItemDto): Promise<StockItem> {
    // Check if stock item exists
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Stock item with id ${id} not found`);
    }

    const { query, params } = this.buildUpdateQuery(data, id);
    await this.db.run(query, params);

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error('Failed to update stock item');
    }

    return updated;
  }

  override async delete(id: string): Promise<void> {
    return await this.runInTransaction(async (db) => {
      // Check if stock item exists first
      const existing = await this.findById(id);
      if (!existing) {
        throw new Error(`Stock item with id ${id} not found`);
      }

      // Check if stock item is used in any bills at all (paid or unpaid)
      const anyBillsQuery = `
        SELECT COUNT(*) as count
        FROM bill_line_items bli
        WHERE bli.stock_item_id = ?
      `;
      
      const anyBillsResult = await db.get(anyBillsQuery, [id]);
      const anyBillsCount = anyBillsResult?.count || 0;
      
      if (anyBillsCount > 0) {
        throw new Error('Cannot delete stock item that has been used in bills. Stock item can only be deleted if it has never been used in any bills.');
      }

      // Delete associated stock movements first
      await db.run('DELETE FROM stock_movements WHERE stock_item_id = ?', [id]);

      // If no bills use this stock item, we can safely delete it
      await db.run('DELETE FROM stock_items WHERE id = ?', [id]);
    });
  }

  async findBySku(sku: string): Promise<StockItem | null> {
    // This method is no longer needed since we removed SKU
    return null;
  }

  async adjustQuantity(id: string, quantity: number, type: 'add' | 'subtract', notes?: string): Promise<StockItem> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Stock item with id ${id} not found`);
    }

    const adjustment = type === 'add' ? quantity : -quantity;
    const newQuantity = Math.max(0, existing.quantity + adjustment);

    // Update stock quantity
    const updateQuery = 'UPDATE stock_items SET quantity = ?, updated_at = ? WHERE id = ?';
    await this.db.run(updateQuery, [newQuantity, new Date().toISOString(), id]);

    // Create stock movement record
    const movementId = uuidv4();
    const movementQuery = `
      INSERT INTO stock_movements (
        id, stock_item_id, type, quantity, notes, date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    const now = new Date().toISOString();
    await this.db.run(movementQuery, [
      movementId,
      id,
      type === 'add' ? 'Purchase' : 'Adjustment',
      adjustment,
      notes || null,
      now,
      now
    ]);

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error('Failed to update stock item');
    }

    return updated;
  }

  async getLowStockItems(): Promise<StockItem[]> {
    // Since we removed min_stock_level, we'll consider items with quantity <= 10 as low stock
    const query = 'SELECT * FROM stock_items WHERE quantity <= 10 ORDER BY quantity ASC';
    const rows = await this.db.all(query, []);
    return rows.map(row => this.mapRowToStockItem(row));
  }

  private mapRowToStockItem(row: any): StockItem {
    return {
      id: row.id,
      name: row.name,
      quantity: Number(row.quantity),
      price: Number(row.price),
      category: row.category || undefined,
      description: row.description || undefined,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }
}