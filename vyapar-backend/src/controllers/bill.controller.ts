import { Request, Response } from 'express';
import { BillRepository } from '../repositories/bill.repository';
import { PaymentRepository } from '../repositories/payment.repository';
import { getDatabaseInstance } from '../database/connection';
import { CreateBillDto, CreatePaymentDto, BillFilters } from '../models/dtos';
import { validateCreateBill, validateCreatePaymentRequest } from '../models/validation';

export class BillController {
  private billRepository: BillRepository;
  private paymentRepository: PaymentRepository;

  constructor() {
    const db = getDatabaseInstance();
    this.billRepository = new BillRepository(db);
    this.paymentRepository = new PaymentRepository(db);
  }

  async createBill(req: Request, res: Response): Promise<void> {
    try {
      const validationResult = validateCreateBill(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: validationResult.error.errors
        });
        return;
      }

      const billData = validationResult.data as CreateBillDto;
      const bill = await this.billRepository.create(billData);

      res.status(201).json({
        success: true,
        data: bill,
        message: 'Bill created successfully'
      });
    } catch (error) {
      console.error('Error creating bill:', error);
      res.status(500).json({
        error: 'Failed to create bill',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getBill(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Bill ID is required'
        });
        return;
      }

      const bill = await this.billRepository.findByIdWithDetails(id);

      if (!bill) {
        res.status(404).json({
          error: 'Bill not found'
        });
        return;
      }

      res.json({
        success: true,
        data: bill
      });
    } catch (error) {
      console.error('Error fetching bill:', error);
      res.status(500).json({
        error: 'Failed to fetch bill',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getAllBills(req: Request, res: Response): Promise<void> {
    try {
      const filters: BillFilters = {
        page: parseInt(req.query['page'] as string) || 1,
        limit: parseInt(req.query['limit'] as string) || 10,
        sortBy: req.query['sortBy'] as string || 'created_at',
        sortOrder: req.query['sortOrder'] as 'asc' | 'desc' || 'desc'
      };

      // Only add optional properties if they have actual values
      if (req.query['clientId']) {
        filters.clientId = req.query['clientId'] as string;
      }
      
      if (req.query['status']) {
        filters.status = req.query['status'] as any;
      }
      
      if (req.query['dateFrom']) {
        filters.dateFrom = req.query['dateFrom'] as string;
      }
      
      if (req.query['dateTo']) {
        filters.dateTo = req.query['dateTo'] as string;
      }

      const result = await this.billRepository.findAll(filters);

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination
      });
    } catch (error) {
      console.error('Error fetching bills:', error);
      res.status(500).json({
        error: 'Failed to fetch bills',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async addPayment(req: Request, res: Response): Promise<void> {
    try {
      const { billId } = req.params;
      if (!billId) {
        res.status(400).json({
          error: 'Bill ID is required'
        });
        return;
      }
      
      const validationResult = validateCreatePaymentRequest(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: validationResult.error.errors
        });
        return;
      }

      // Build payment data with only defined properties
      const paymentData: CreatePaymentDto = {
        billId,
        amount: validationResult.data.amount,
        date: validationResult.data.date,
        mode: validationResult.data.mode
      };

      // Only add optional properties if they have actual values
      if (validationResult.data.reference !== undefined) {
        paymentData.reference = validationResult.data.reference;
      }
      if (validationResult.data.notes !== undefined) {
        paymentData.notes = validationResult.data.notes;
      }

      const payment = await this.paymentRepository.create(paymentData);

      res.status(201).json({
        success: true,
        data: payment,
        message: 'Payment added successfully'
      });
    } catch (error) {
      console.error('Error adding payment:', error);
      res.status(500).json({
        error: 'Failed to add payment',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getBillsByClient(req: Request, res: Response): Promise<void> {
    try {
      const { clientId } = req.params;
      if (!clientId) {
        res.status(400).json({
          error: 'Client ID is required'
        });
        return;
      }

      const bills = await this.billRepository.findByClientId(clientId);

      res.json({
        success: true,
        data: bills
      });
    } catch (error) {
      console.error('Error fetching client bills:', error);
      res.status(500).json({
        error: 'Failed to fetch client bills',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getOutstandingBills(_req: Request, res: Response): Promise<void> {
    try {
      const bills = await this.billRepository.findOutstandingBills();

      res.json({
        success: true,
        data: bills
      });
    } catch (error) {
      console.error('Error fetching outstanding bills:', error);
      res.status(500).json({
        error: 'Failed to fetch outstanding bills',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}