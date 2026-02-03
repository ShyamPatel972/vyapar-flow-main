import { v4 as uuidv4 } from 'uuid';
import { DatabaseConnection } from '../database/connection';
import { AbstractBaseRepository } from './base.repository';
import { Client, ClientWithOutstanding } from '../models/entities';
import { CreateClientDto, UpdateClientDto, ClientFilters } from '../models/dtos';

export interface IClientRepository {
  create(data: CreateClientDto): Promise<Client>;
  findById(id: string): Promise<Client | null>;
  findByIdWithOutstanding(id: string): Promise<ClientWithOutstanding | null>;
  findAll(filters: ClientFilters): Promise<{ data: ClientWithOutstanding[]; pagination: any }>;
  update(id: string, data: UpdateClientDto): Promise<Client>;
  delete(id: string): Promise<void>;
  findByPhone(phone: string): Promise<Client | null>;
  findByGstNumber(gstNumber: string): Promise<Client | null>;
  calculateOutstandingAmount(clientId: string): Promise<number>;
  exists(id: string): Promise<boolean>;
}

export class ClientRepository extends AbstractBaseRepository<Client, CreateClientDto, UpdateClientDto, ClientFilters> 
  implements IClientRepository {

  constructor(db: DatabaseConnection) {
    super(db, 'clients');
  }

  async create(data: CreateClientDto): Promise<Client> {
    const id = uuidv4();
    const now = new Date().toISOString();

    // Check for duplicate phone
    const existingByPhone = await this.findByPhone(data.phone);
    if (existingByPhone) {
      throw new Error(`Client with phone ${data.phone} already exists`);
    }

    // Check for duplicate GST number if provided
    if (data.gstNumber) {
      const existingByGst = await this.findByGstNumber(data.gstNumber);
      if (existingByGst) {
        throw new Error(`Client with GST number ${data.gstNumber} already exists`);
      }
    }

    const query = `
      INSERT INTO clients (
        id, name, phone, email, address, gst_number, client_type, credit_limit, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      id,
      data.name,
      data.phone,
      data.email || null,
      data.address || null,
      data.gstNumber || null,
      data.clientType,
      data.creditLimit || null,
      now,
      now
    ];

    await this.db.run(query, params);
    
    const created = await this.findById(id);
    if (!created) {
      throw new Error('Failed to create client');
    }

    return created;
  }

  async findById(id: string): Promise<Client | null> {
    const query = 'SELECT * FROM clients WHERE id = ?';
    const row = await this.db.get(query, [id]);
    
    if (!row) {
      return null;
    }

    return this.mapRowToClient(row);
  }

  async findByIdWithOutstanding(id: string): Promise<ClientWithOutstanding | null> {
    const client = await this.findById(id);
    if (!client) {
      return null;
    }

    const outstandingAmount = await this.calculateOutstandingAmount(id);
    
    return {
      ...client,
      outstandingAmount
    };
  }

  override async findAll(filters: ClientFilters): Promise<{ data: ClientWithOutstanding[]; pagination: any }> {
    const { page = 1, limit = 10, search, clientType, hasOutstanding, sortBy = 'created_at', sortOrder = 'desc' } = filters;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];

    if (search) {
      whereConditions.push('(name LIKE ? OR phone LIKE ? OR email LIKE ? OR gst_number LIKE ?)');
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (clientType) {
      whereConditions.push('client_type = ?');
      params.push(clientType);
    }

    // For hasOutstanding filter, we need a subquery
    if (hasOutstanding !== undefined) {
      const outstandingCondition = hasOutstanding 
        ? `EXISTS (
            SELECT 1 FROM bills 
            WHERE bills.client_id = clients.id 
            AND (bills.total_amount - bills.total_paid) > 0
          )`
        : `NOT EXISTS (
            SELECT 1 FROM bills 
            WHERE bills.client_id = clients.id 
            AND (bills.total_amount - bills.total_paid) > 0
          )`;
      whereConditions.push(outstandingCondition);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Validate sortBy to prevent SQL injection
    const allowedSortFields = ['name', 'phone', 'client_type', 'created_at', 'updated_at'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM clients ${whereClause}`;
    const countResult = await this.db.get(countQuery, params);
    const total = countResult?.total || 0;

    // Get paginated data
    const dataQuery = `
      SELECT * FROM clients 
      ${whereClause} 
      ORDER BY ${safeSortBy} ${safeSortOrder} 
      LIMIT ? OFFSET ?
    `;
    const rows = await this.db.all(dataQuery, [...params, limit, offset]);

    // Convert rows to clients and calculate outstanding amounts
    const clients: ClientWithOutstanding[] = [];
    for (const row of rows) {
      const client = this.mapRowToClient(row);
      const outstandingAmount = await this.calculateOutstandingAmount(client.id);
      clients.push({
        ...client,
        outstandingAmount
      });
    }

    return {
      data: clients,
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

  async update(id: string, data: UpdateClientDto): Promise<Client> {
    // Check if client exists
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Client with id ${id} not found`);
    }

    // Check for duplicate phone if phone is being updated
    if (data.phone && data.phone !== existing.phone) {
      const existingByPhone = await this.findByPhone(data.phone);
      if (existingByPhone && existingByPhone.id !== id) {
        throw new Error(`Client with phone ${data.phone} already exists`);
      }
    }

    // Check for duplicate GST number if GST is being updated
    if (data.gstNumber && data.gstNumber !== existing.gstNumber) {
      const existingByGst = await this.findByGstNumber(data.gstNumber);
      if (existingByGst && existingByGst.id !== id) {
        throw new Error(`Client with GST number ${data.gstNumber} already exists`);
      }
    }

    const { query, params } = this.buildUpdateQuery(data, id);
    await this.db.run(query, params);

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error('Failed to update client');
    }

    return updated;
  }

  override async delete(id: string): Promise<void> {
    return await this.transactionManager.executeTransaction(async (db) => {
      // Check if client has any unpaid bills (outstanding amount > 0)
      const outstandingQuery = `
        SELECT 
          COALESCE(SUM(
            CASE 
              WHEN b.total_amount IS NULL THEN 0
              ELSE b.total_amount - COALESCE(p.total_paid, 0)
            END
          ), 0) as outstanding_amount
        FROM clients c
        LEFT JOIN bills b ON c.id = b.client_id
        LEFT JOIN (
          SELECT 
            bill_id, 
            SUM(amount) as total_paid 
          FROM payments 
          GROUP BY bill_id
        ) p ON b.id = p.bill_id
        WHERE c.id = ?
      `;
      
      const outstandingResult = await db.get(outstandingQuery, [id]);
      const outstandingAmount = outstandingResult?.outstanding_amount || 0;
      
      if (outstandingAmount > 0) {
        throw new Error(`Cannot delete client with outstanding bills. Outstanding amount: ₹${outstandingAmount}`);
      }

      // If no outstanding amount, delete all associated data in correct order
      // 1. Get all bill IDs for this client
      const billsQuery = 'SELECT id FROM bills WHERE client_id = ?';
      const bills = await db.all(billsQuery, [id]);
      
      if (bills && bills.length > 0) {
        const billIds = bills.map(bill => bill.id);
        const placeholders = billIds.map(() => '?').join(',');
        
        // 2. Delete payments for these bills
        await db.run(`DELETE FROM payments WHERE bill_id IN (${placeholders})`, billIds);
        
        // 3. Delete bill line items for these bills
        await db.run(`DELETE FROM bill_line_items WHERE bill_id IN (${placeholders})`, billIds);
        
        // 4. Delete the bills themselves
        await db.run(`DELETE FROM bills WHERE client_id = ?`, [id]);
      }
      
      // 5. Finally delete the client
      await db.run('DELETE FROM clients WHERE id = ?', [id]);
    });
  }

  async findByPhone(phone: string): Promise<Client | null> {
    const query = 'SELECT * FROM clients WHERE phone = ?';
    const row = await this.db.get(query, [phone]);
    
    if (!row) {
      return null;
    }

    return this.mapRowToClient(row);
  }

  async findByGstNumber(gstNumber: string): Promise<Client | null> {
    const query = 'SELECT * FROM clients WHERE gst_number = ?';
    const row = await this.db.get(query, [gstNumber]);
    
    if (!row) {
      return null;
    }

    return this.mapRowToClient(row);
  }

  async calculateOutstandingAmount(clientId: string): Promise<number> {
    const query = `
      SELECT COALESCE(SUM(total_amount - total_paid), 0) as outstanding
      FROM bills 
      WHERE client_id = ? AND (total_amount - total_paid) > 0
    `;
    
    const result = await this.db.get(query, [clientId]);
    return Number(result?.outstanding || 0);
  }

  private mapRowToClient(row: any): Client {
    const client: Client = {
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email || undefined,
      address: row.address || undefined,
      gstNumber: row.gst_number || undefined,
      clientType: row.client_type,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };

    if (row.credit_limit !== null && row.credit_limit !== undefined) {
      client.creditLimit = Number(row.credit_limit);
    }

    return client;
  }
}