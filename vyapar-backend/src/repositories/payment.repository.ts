import { v4 as uuidv4 } from 'uuid';
import { DatabaseConnection } from '../database/connection';
import { AbstractBaseRepository } from './base.repository';
import { Payment } from '../models/entities';
import { CreatePaymentDto, PaymentFilters } from '../models/dtos';
import { BillRepository } from './bill.repository';

export interface IPaymentRepository {
  create(data: CreatePaymentDto): Promise<Payment>;
  findById(id: string): Promise<Payment | null>;
  findAll(filters: PaymentFilters): Promise<{ data: Payment[]; pagination: any }>;
  delete(id: string): Promise<void>;
  findByBillId(billId: string): Promise<Payment[]>;
  exists(id: string): Promise<boolean>;
}

export class PaymentRepository extends AbstractBaseRepository<Payment, CreatePaymentDto, never, PaymentFilters> 
  implements IPaymentRepository {

  private billRepository: BillRepository;

  constructor(db: DatabaseConnection) {
    super(db, 'payments');
    this.billRepository = new BillRepository(db);
  }

  async create(data: CreatePaymentDto): Promise<Payment> {
    const id = uuidv4();
    const now = new Date().toISOString();

    // Validate bill exists and get details
    const billQuery = 'SELECT * FROM bills WHERE id = ?';
    const bill = await this.db.get(billQuery, [data.billId]);
    if (!bill) {
      throw new Error('Bill not found');
    }

    // Calculate current total paid
    const paymentsQuery = 'SELECT COALESCE(SUM(amount), 0) as total_paid FROM payments WHERE bill_id = ?';
    const paymentsResult = await this.db.get(paymentsQuery, [data.billId]);
    const currentPaid = Number(paymentsResult?.total_paid || 0);
    const pendingAmount = Number(bill.total_amount) - currentPaid;

    // Validate payment amount
    if (data.amount <= 0) {
      throw new Error('Payment amount must be greater than 0');
    }

    if (data.amount > pendingAmount) {
      throw new Error(`Payment amount cannot exceed pending balance of ₹${pendingAmount.toFixed(2)}`);
    }

    // Create payment
    const query = `
      INSERT INTO payments (
        id, bill_id, amount, date, mode, reference, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      id,
      data.billId,
      data.amount,
      data.date,
      data.mode,
      data.reference || null,
      data.notes || null,
      now
    ];

    await this.db.run(query, params);

    // Update bill status
    await this.billRepository.updateBillStatus(data.billId);

    const created = await this.findById(id);
    if (!created) {
      throw new Error('Failed to create payment');
    }

    return created;
  }

  async findById(id: string): Promise<Payment | null> {
    const query = 'SELECT * FROM payments WHERE id = ?';
    const row = await this.db.get(query, [id]);
    
    if (!row) {
      return null;
    }

    return this.mapRowToPayment(row);
  }

  override async findAll(filters: PaymentFilters): Promise<{ data: Payment[]; pagination: any }> {
    const { page = 1, limit = 10, billId, mode, dateFrom, dateTo, sortBy = 'created_at', sortOrder = 'desc' } = filters;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];

    if (billId) {
      whereConditions.push('bill_id = ?');
      params.push(billId);
    }

    if (mode) {
      whereConditions.push('mode = ?');
      params.push(mode);
    }

    if (dateFrom) {
      whereConditions.push('date >= ?');
      params.push(dateFrom);
    }

    if (dateTo) {
      whereConditions.push('date <= ?');
      params.push(dateTo);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Validate sortBy to prevent SQL injection
    const allowedSortFields = ['amount', 'date', 'mode', 'created_at'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM payments ${whereClause}`;
    const countResult = await this.db.get(countQuery, params);
    const total = countResult?.total || 0;

    // Get paginated data
    const dataQuery = `
      SELECT * FROM payments 
      ${whereClause} 
      ORDER BY ${safeSortBy} ${safeSortOrder} 
      LIMIT ? OFFSET ?
    `;
    const rows = await this.db.all(dataQuery, [...params, limit, offset]);

    const payments = rows.map(row => this.mapRowToPayment(row));

    return {
      data: payments,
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

  async update(_id: string, _data: never): Promise<Payment> {
    throw new Error('Payment updates are not supported. Delete and recreate the payment instead.');
  }

  override async delete(id: string): Promise<void> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Payment with id ${id} not found`);
    }

    await super.delete(id);

    // Update bill status after payment deletion
    await this.billRepository.updateBillStatus(existing.billId);
  }

  async findByBillId(billId: string): Promise<Payment[]> {
    const query = 'SELECT * FROM payments WHERE bill_id = ? ORDER BY date DESC';
    const rows = await this.db.all(query, [billId]);
    return rows.map(row => this.mapRowToPayment(row));
  }

  private mapRowToPayment(row: any): Payment {
    return {
      id: row.id,
      billId: row.bill_id,
      amount: Number(row.amount),
      date: new Date(row.date),
      mode: row.mode,
      reference: row.reference || undefined,
      notes: row.notes || undefined,
      createdAt: new Date(row.created_at)
    };
  }
}