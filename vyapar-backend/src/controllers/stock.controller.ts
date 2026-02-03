import { Request, Response } from 'express';
import { StockRepository } from '../repositories';
import { getDatabaseInstance } from '../database/connection';
import { CreateStockItemDto, UpdateStockItemDto, StockFilters } from '../models/dtos';
import { validateCreateStockItem, validateUpdateStockItem } from '../models/validation';

export class StockController {
  private stockRepository: StockRepository;

  constructor() {
    const db = getDatabaseInstance();
    this.stockRepository = new StockRepository(db);
  }

  async createStockItem(req: Request, res: Response): Promise<void> {
    try {
      const validationResult = validateCreateStockItem(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: validationResult.error.errors
        });
        return;
      }

      const stockData: CreateStockItemDto = {
        name: validationResult.data.name,
        quantity: validationResult.data.quantity,
        price: validationResult.data.price,
        ...(validationResult.data.category && { category: validationResult.data.category }),
        ...(validationResult.data.description && { description: validationResult.data.description })
      };
      
      const stockItem = await this.stockRepository.create(stockData);

      res.status(201).json({
        success: true,
        data: stockItem,
        message: 'Stock item created successfully'
      });
    } catch (error) {
      console.error('Error creating stock item:', error);
      res.status(500).json({
        error: 'Failed to create stock item',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getStockItem(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Stock item ID is required'
        });
        return;
      }

      const stockItem = await this.stockRepository.findById(id);

      if (!stockItem) {
        res.status(404).json({
          error: 'Stock item not found'
        });
        return;
      }

      res.json({
        success: true,
        data: stockItem
      });
    } catch (error) {
      console.error('Error fetching stock item:', error);
      res.status(500).json({
        error: 'Failed to fetch stock item',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getAllStockItems(req: Request, res: Response): Promise<void> {
    try {
      const filters: StockFilters = {
        page: parseInt(req.query['page'] as string) || 1,
        limit: parseInt(req.query['limit'] as string) || 10,
        sortBy: req.query['sortBy'] as string || 'created_at',
        sortOrder: req.query['sortOrder'] as 'asc' | 'desc' || 'desc'
      };

      // Only add optional properties if they have actual values
      if (req.query['search']) {
        filters.search = req.query['search'] as string;
      }
      
      if (req.query['category']) {
        filters.category = req.query['category'] as string;
      }

      const result = await this.stockRepository.findAll(filters);

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination
      });
    } catch (error) {
      console.error('Error fetching stock items:', error);
      res.status(500).json({
        error: 'Failed to fetch stock items',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async updateStockItem(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Stock item ID is required'
        });
        return;
      }
      
      const validationResult = validateUpdateStockItem(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: validationResult.error.errors
        });
        return;
      }

      // Build update data with only defined properties
      const updateData: UpdateStockItemDto = {};
      const validatedData = validationResult.data;

      if (validatedData.name !== undefined) {
        updateData.name = validatedData.name;
      }
      if (validatedData.quantity !== undefined) {
        updateData.quantity = validatedData.quantity;
      }
      if (validatedData.price !== undefined) {
        updateData.price = validatedData.price;
      }
      if (validatedData.category !== undefined) {
        updateData.category = validatedData.category;
      }
      if (validatedData.description !== undefined) {
        updateData.description = validatedData.description;
      }

      const stockItem = await this.stockRepository.update(id, updateData);

      res.json({
        success: true,
        data: stockItem,
        message: 'Stock item updated successfully'
      });
    } catch (error) {
      console.error('Error updating stock item:', error);
      const statusCode = error instanceof Error && error.message.includes('not found') ? 404 : 500;
      res.status(statusCode).json({
        error: 'Failed to update stock item',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async deleteStockItem(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Stock item ID is required'
        });
        return;
      }

      await this.stockRepository.delete(id);

      res.json({
        success: true,
        message: 'Stock item deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting stock item:', error);
      const statusCode = error instanceof Error && error.message.includes('not found') ? 404 : 500;
      res.status(statusCode).json({
        error: 'Failed to delete stock item',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async adjustStock(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Stock item ID is required'
        });
        return;
      }

      const { quantity, type, notes } = req.body;

      if (!quantity || !type || !['add', 'subtract'].includes(type)) {
        res.status(400).json({
          error: 'Invalid request',
          message: 'quantity and type (add/subtract) are required'
        });
        return;
      }

      const result = await this.stockRepository.adjustQuantity(id, quantity, type, notes);

      res.json({
        success: true,
        data: result,
        message: `Stock ${type === 'add' ? 'added' : 'reduced'} successfully`
      });
    } catch (error) {
      console.error('Error adjusting stock:', error);
      res.status(500).json({
        error: 'Failed to adjust stock',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}