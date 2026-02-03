import { Request, Response } from 'express';
import { ClientRepository } from '../repositories/client.repository';
import { getDatabaseInstance } from '../database/connection';
import { CreateClientDto, UpdateClientDto, ClientFilters } from '../models/dtos';
import { validateCreateClient, validateUpdateClient } from '../models/validation';

export class ClientController {
  private clientRepository: ClientRepository;

  constructor() {
    const db = getDatabaseInstance();
    this.clientRepository = new ClientRepository(db);
  }

  async createClient(req: Request, res: Response): Promise<void> {
    try {
      // Validate request body
      const validationResult = validateCreateClient(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: validationResult.error.errors
        });
        return;
      }

      // Build client data with only defined properties
      const clientData: CreateClientDto = {
        name: validationResult.data.name,
        phone: validationResult.data.phone,
        clientType: validationResult.data.clientType
      };

      // Only add optional properties if they have actual values
      if (validationResult.data.email !== undefined) {
        clientData.email = validationResult.data.email;
      }
      if (validationResult.data.address !== undefined) {
        clientData.address = validationResult.data.address;
      }
      if (validationResult.data.gstNumber !== undefined) {
        clientData.gstNumber = validationResult.data.gstNumber;
      }
      if (validationResult.data.creditLimit !== undefined) {
        clientData.creditLimit = validationResult.data.creditLimit;
      }

      const client = await this.clientRepository.create(clientData);

      res.status(201).json({
        success: true,
        data: client,
        message: 'Client created successfully'
      });
    } catch (error) {
      console.error('Error creating client:', error);
      res.status(500).json({
        error: 'Failed to create client',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getClient(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Client ID is required'
        });
        return;
      }

      const client = await this.clientRepository.findByIdWithOutstanding(id);

      if (!client) {
        res.status(404).json({
          error: 'Client not found'
        });
        return;
      }

      res.json({
        success: true,
        data: client
      });
    } catch (error) {
      console.error('Error fetching client:', error);
      res.status(500).json({
        error: 'Failed to fetch client',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getAllClients(req: Request, res: Response): Promise<void> {
    try {
      const filters: ClientFilters = {
        page: parseInt(req.query['page'] as string) || 1,
        limit: parseInt(req.query['limit'] as string) || 10,
        sortBy: req.query['sortBy'] as string || 'created_at',
        sortOrder: req.query['sortOrder'] as 'asc' | 'desc' || 'desc'
      };

      // Only add optional properties if they have actual values
      if (req.query['search']) {
        filters.search = req.query['search'] as string;
      }
      
      if (req.query['clientType']) {
        filters.clientType = req.query['clientType'] as any;
      }
      
      if (req.query['hasOutstanding'] === 'true') {
        filters.hasOutstanding = true;
      } else if (req.query['hasOutstanding'] === 'false') {
        filters.hasOutstanding = false;
      }

      const result = await this.clientRepository.findAll(filters);

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination
      });
    } catch (error) {
      console.error('Error fetching clients:', error);
      res.status(500).json({
        error: 'Failed to fetch clients',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async updateClient(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Client ID is required'
        });
        return;
      }
      
      // Validate request body
      const validationResult = validateUpdateClient(req.body);
      if (!validationResult.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: validationResult.error.errors
        });
        return;
      }

      // Build update data with only defined properties
      const updateData: UpdateClientDto = {};
      const validatedData = validationResult.data;

      if (validatedData.name !== undefined) {
        updateData.name = validatedData.name;
      }
      if (validatedData.phone !== undefined) {
        updateData.phone = validatedData.phone;
      }
      if (validatedData.email !== undefined) {
        updateData.email = validatedData.email;
      }
      if (validatedData.address !== undefined) {
        updateData.address = validatedData.address;
      }
      if (validatedData.gstNumber !== undefined) {
        updateData.gstNumber = validatedData.gstNumber;
      }
      if (validatedData.clientType !== undefined) {
        updateData.clientType = validatedData.clientType;
      }
      if (validatedData.creditLimit !== undefined) {
        updateData.creditLimit = validatedData.creditLimit;
      }

      const client = await this.clientRepository.update(id, updateData);

      res.json({
        success: true,
        data: client,
        message: 'Client updated successfully'
      });
    } catch (error) {
      console.error('Error updating client:', error);
      const statusCode = error instanceof Error && error.message.includes('not found') ? 404 : 500;
      res.status(statusCode).json({
        error: 'Failed to update client',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async deleteClient(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          error: 'Client ID is required'
        });
        return;
      }

      await this.clientRepository.delete(id);

      res.json({
        success: true,
        message: 'Client deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting client:', error);
      const statusCode = error instanceof Error && error.message.includes('not found') ? 404 : 500;
      res.status(statusCode).json({
        error: 'Failed to delete client',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}