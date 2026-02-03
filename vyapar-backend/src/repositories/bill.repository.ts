import { v4 as uuidv4 } from 'uuid';
import { DatabaseConnection } from '../database/connection';
import { AbstractBaseRepository } from './base.repository';
import { Bill, BillWithDetails, BillLineItem } from '../models/entities';
import { CreateBillDto, UpdateBillDto, BillFilters } from '../models/dtos';

export interface IBillRepository {
  create(data: CreateBillDto): Promise<Bill>;
  findById(id: string): Promise<Bill | null>;
  findByIdWithDetails(id: string): Promise<BillWithDetails | null>;
  findAll(filters: BillFilters): Promise<{ data: BillWithDetails[]; pagination: any }>;
  update(id: string, data: UpdateBillDto): Promise<Bill>;
  delete(id: string): Promise<void>;
  findByBillNumber(billNumber: string): Promise<Bill | null>;
  findByClientId(clientId: string): Promise<BillWithDetails[]>;
  findOutstandingBills(): Promise<BillWithDetails[]>;
  updateBillStatus(id: string): Promise<void>;
  exists(id: string): Promise<boolean>;
}

export class BillRepository extends AbstractBaseRepository<Bill, CreateBillDto, UpdateBillDto, BillFilters> 
  implements IBillRepository {

  constructor(db: DatabaseConnection) {
    super(db, 'bills');
  }

  async create(data: CreateBillDto): Promise<Bill> {
    return await this.transactionManager.executeTransaction(async (db) => {
      const billId = uuidv4();
      const now = new Date().toISOString();

      // Check for duplicate bill number
      const existingBill = await this.findByBillNumber(data.billNumber);
      if (existingBill) {
        throw new Error(`Bill number ${data.billNumber} already exists`);
      }

      // Validate client exists
      const clientQuery = 'SELECT id FROM clients WHERE id = ?';
      const client = await db.get(clientQuery, [data.clientId]);
      if (!client) {
        throw new Error('Client not found');
      }

      // Validate stock items and calculate total
      let totalAmount = 0;
      const validatedLineItems = [];

      for (const item of data.lineItems) {
        const stockQuery = 'SELECT * FROM stock_items WHERE id = ?';
        const stockItem = await db.get(stockQuery, [item.stockItemId]);
        
        if (!stockItem) {
          throw new Error(`Stock item not found: ${item.stockItemId}`);
        }

        if (stockItem.quantity < item.quantity) {
          throw new Error(`Insufficient stock for ${stockItem.name}. Available: ${stockItem.quantity}, Required: ${item.quantity}`);
        }

        const lineTotal = item.quantity * item.pricePerUnit;
        totalAmount += lineTotal;

        validatedLineItems.push({
          ...item,
          itemName: stockItem.name,
          totalPrice: lineTotal
        });
      }

      // Create bill
      const billQuery = `
        INSERT INTO bills (
          id, bill_number, client_id, date, total_amount, total_paid, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      await db.run(billQuery, [
        billId,
        data.billNumber,
        data.clientId,
        data.date,
        totalAmount,
        0,
        'Unpaid',
        now,
        now
      ]);

      // Create bill line items and update stock
      for (const item of validatedLineItems) {
        const lineItemId = uuidv4();
        
        // Insert line item
        const lineItemQuery = `
          INSERT INTO bill_line_items (
            id, bill_id, stock_item_id, item_name, quantity, price_per_unit, total_price
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        await db.run(lineItemQuery, [
          lineItemId,
          billId,
          item.stockItemId,
          item.itemName,
          item.quantity,
          item.pricePerUnit,
          item.totalPrice
        ]);

        // Update stock quantity
        const updateStockQuery = 'UPDATE stock_items SET quantity = quantity - ?, updated_at = ? WHERE id = ?';
        await db.run(updateStockQuery, [item.quantity, now, item.stockItemId]);

        // Create stock movement
        const movementId = uuidv4();
        const movementQuery = `
          INSERT INTO stock_movements (
            id, stock_item_id, type, quantity, reference, date, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        await db.run(movementQuery, [
          movementId,
          item.stockItemId,
          'Sale',
          -item.quantity,
          data.billNumber,
          data.date,
          now
        ]);
      }

      const created = await this.findById(billId);
      if (!created) {
        throw new Error('Failed to create bill');
      }

      return created;
    });
  }

  async findById(id: string): Promise<Bill | null> {
    const query = 'SELECT * FROM bills WHERE id = ?';
    const row = await this.db.get(query, [id]);
    
    if (!row) {
      return null;
    }

    return this.mapRowToBill(row);
  }

  async findByIdWithDetails(id: string): Promise<BillWithDetails | null> {
    const bill = await this.findById(id);
    if (!bill) {
      return null;
    }

    // Get client details
    const clientQuery = 'SELECT * FROM clients WHERE id = ?';
    const clientRow = await this.db.get(clientQuery, [bill.clientId]);
    if (!clientRow) {
      throw new Error('Client not found');
    }

    const client: any = {
      id: clientRow.id,
      name: clientRow.name,
      phone: clientRow.phone,
      clientType: clientRow.client_type,
      createdAt: new Date(clientRow.created_at),
      updatedAt: new Date(clientRow.updated_at)
    };

    // Only add optional properties if they have actual values
    if (clientRow.email !== null && clientRow.email !== undefined) {
      client.email = clientRow.email;
    }
    if (clientRow.address !== null && clientRow.address !== undefined) {
      client.address = clientRow.address;
    }
    if (clientRow.gst_number !== null && clientRow.gst_number !== undefined) {
      client.gstNumber = clientRow.gst_number;
    }
    if (clientRow.credit_limit !== null && clientRow.credit_limit !== undefined) {
      client.creditLimit = Number(clientRow.credit_limit);
    }

    // Get line items
    const lineItemsQuery = 'SELECT * FROM bill_line_items WHERE bill_id = ?';
    const lineItemRows = await this.db.all(lineItemsQuery, [id]);
    const lineItems = lineItemRows.map(row => this.mapRowToBillLineItem(row));

    // Get payments
    const paymentsQuery = 'SELECT * FROM payments WHERE bill_id = ? ORDER BY date DESC';
    const paymentRows = await this.db.all(paymentsQuery, [id]);
    const payments = paymentRows.map(row => ({
      id: row.id,
      billId: row.bill_id,
      amount: Number(row.amount),
      date: new Date(row.date),
      mode: row.mode,
      reference: row.reference || undefined,
      notes: row.notes || undefined,
      createdAt: new Date(row.created_at)
    }));

    return {
      ...bill,
      client,
      lineItems,
      payments,
      outstandingAmount: bill.totalAmount - payments.reduce((sum, p) => sum + p.amount, 0)
    };
  }

  override async findAll(filters: BillFilters): Promise<{ data: BillWithDetails[]; pagination: any }> {
    const { page = 1, limit = 10, clientId, status, dateFrom, dateTo, sortBy = 'created_at', sortOrder = 'desc' } = filters;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];

    if (clientId) {
      whereConditions.push('b.client_id = ?');
      params.push(clientId);
    }

    if (status) {
      whereConditions.push('b.status = ?');
      params.push(status);
    }

    if (dateFrom) {
      whereConditions.push('b.date >= ?');
      params.push(dateFrom);
    }

    if (dateTo) {
      whereConditions.push('b.date <= ?');
      params.push(dateTo);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Validate sortBy to prevent SQL injection
    const allowedSortFields = ['bill_number', 'date', 'total_amount', 'status', 'created_at', 'updated_at'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? `b.${sortBy}` : 'b.created_at';
    const safeSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM bills b 
      JOIN clients c ON b.client_id = c.id 
      ${whereClause}
    `;
    const countResult = await this.db.get(countQuery, params);
    const total = countResult?.total || 0;

    // Get paginated data with client names
    const dataQuery = `
      SELECT b.*, c.name as client_name
      FROM bills b 
      JOIN clients c ON b.client_id = c.id 
      ${whereClause} 
      ORDER BY ${safeSortBy} ${safeSortOrder} 
      LIMIT ? OFFSET ?
    `;
    const rows = await this.db.all(dataQuery, [...params, limit, offset]);

    // Convert to BillWithDetails
    const bills: BillWithDetails[] = [];
    for (const row of rows) {
      const bill = this.mapRowToBill(row);
      const billDetails = await this.findByIdWithDetails(bill.id);
      if (billDetails) {
        bills.push(billDetails);
      }
    }

    return {
      data: bills,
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

  async update(id: string, data: UpdateBillDto): Promise<Bill> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Bill with id ${id} not found`);
    }

    const { query, params } = this.buildUpdateQuery(data, id);
    await this.db.run(query, params);

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error('Failed to update bill');
    }

    return updated;
  }

  async findByBillNumber(billNumber: string): Promise<Bill | null> {
    const query = 'SELECT * FROM bills WHERE bill_number = ?';
    const row = await this.db.get(query, [billNumber]);
    
    if (!row) {
      return null;
    }

    return this.mapRowToBill(row);
  }

  async findByClientId(clientId: string): Promise<BillWithDetails[]> {
    const query = 'SELECT * FROM bills WHERE client_id = ? ORDER BY created_at DESC';
    const rows = await this.db.all(query, [clientId]);

    const bills: BillWithDetails[] = [];
    for (const row of rows) {
      const bill = this.mapRowToBill(row);
      const billDetails = await this.findByIdWithDetails(bill.id);
      if (billDetails) {
        bills.push(billDetails);
      }
    }

    return bills;
  }

  async findOutstandingBills(): Promise<BillWithDetails[]> {
    const query = `
      SELECT b.*, c.name as client_name
      FROM bills b 
      JOIN clients c ON b.client_id = c.id 
      WHERE b.status IN ('Unpaid', 'Partially Paid')
      ORDER BY b.date ASC
    `;
    const rows = await this.db.all(query, []);

    const bills: BillWithDetails[] = [];
    for (const row of rows) {
      const bill = this.mapRowToBill(row);
      const billDetails = await this.findByIdWithDetails(bill.id);
      if (billDetails) {
        bills.push(billDetails);
      }
    }

    return bills;
  }

  async updateBillStatus(id: string): Promise<void> {
    // Calculate total paid and update status
    const paymentsQuery = 'SELECT COALESCE(SUM(amount), 0) as total_paid FROM payments WHERE bill_id = ?';
    const paymentsResult = await this.db.get(paymentsQuery, [id]);
    const totalPaid = Number(paymentsResult?.total_paid || 0);

    const billQuery = 'SELECT total_amount FROM bills WHERE id = ?';
    const billResult = await this.db.get(billQuery, [id]);
    const totalAmount = Number(billResult?.total_amount || 0);

    let status: string;
    if (totalPaid >= totalAmount) {
      status = 'Paid';
    } else if (totalPaid > 0) {
      status = 'Partially Paid';
    } else {
      status = 'Unpaid';
    }

    const updateQuery = 'UPDATE bills SET total_paid = ?, status = ?, updated_at = ? WHERE id = ?';
    await this.db.run(updateQuery, [totalPaid, status, new Date().toISOString(), id]);
  }

  private mapRowToBill(row: any): Bill {
    return {
      id: row.id,
      billNumber: row.bill_number,
      clientId: row.client_id,
      date: new Date(row.date),
      totalAmount: Number(row.total_amount),
      totalPaid: Number(row.total_paid),
      status: row.status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  private mapRowToBillLineItem(row: any): BillLineItem {
    return {
      id: row.id,
      billId: row.bill_id,
      stockItemId: row.stock_item_id,
      itemName: row.item_name,
      quantity: row.quantity,
      pricePerUnit: Number(row.price_per_unit),
      totalPrice: Number(row.total_price)
    };
  }
}