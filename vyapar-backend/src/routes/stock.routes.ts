import { Router } from 'express';
import { StockController } from '../controllers/stock.controller';

const router = Router();
const stockController = new StockController();

// GET /api/v1/stock - Get all stock items with pagination and filters
router.get('/', (req, res) => stockController.getAllStockItems(req, res));

// GET /api/v1/stock/:id - Get stock item by ID
router.get('/:id', (req, res) => stockController.getStockItem(req, res));

// POST /api/v1/stock - Create new stock item
router.post('/', (req, res) => stockController.createStockItem(req, res));

// PUT /api/v1/stock/:id - Update stock item
router.put('/:id', (req, res) => stockController.updateStockItem(req, res));

// DELETE /api/v1/stock/:id - Delete stock item
router.delete('/:id', (req, res) => stockController.deleteStockItem(req, res));

// POST /api/v1/stock/:id/adjust - Adjust stock quantity
router.post('/:id/adjust', (req, res) => stockController.adjustStock(req, res));

export default router;