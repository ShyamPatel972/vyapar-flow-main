import { Router } from 'express';
import { ClientController } from '../controllers/client.controller';

const router = Router();
const clientController = new ClientController();

// GET /api/v1/clients - Get all clients with pagination and filters
router.get('/', (req, res) => clientController.getAllClients(req, res));

// GET /api/v1/clients/:id - Get client by ID with outstanding amount
router.get('/:id', (req, res) => clientController.getClient(req, res));

// POST /api/v1/clients - Create new client
router.post('/', (req, res) => clientController.createClient(req, res));

// PUT /api/v1/clients/:id - Update client
router.put('/:id', (req, res) => clientController.updateClient(req, res));

// DELETE /api/v1/clients/:id - Delete client
router.delete('/:id', (req, res) => clientController.deleteClient(req, res));

export default router;