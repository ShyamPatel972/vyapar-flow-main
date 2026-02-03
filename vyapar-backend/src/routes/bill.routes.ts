import { Router } from 'express';
import { BillController } from '../controllers/bill.controller';

const router = Router();
const billController = new BillController();

// GET /api/v1/bills - Get all bills with pagination and filters
router.get('/', (req, res) => billController.getAllBills(req, res));

// GET /api/v1/bills/outstanding - Get outstanding bills
router.get('/outstanding', (req, res) => billController.getOutstandingBills(req, res));

// GET /api/v1/bills/client/:clientId - Get bills by client
router.get('/client/:clientId', (req, res) => billController.getBillsByClient(req, res));

// GET /api/v1/bills/:id - Get bill by ID with details
router.get('/:id', (req, res) => billController.getBill(req, res));

// POST /api/v1/bills - Create new bill
router.post('/', (req, res) => billController.createBill(req, res));

// POST /api/v1/bills/:billId/payments - Add payment to bill
router.post('/:billId/payments', (req, res) => billController.addPayment(req, res));

export default router;