import { Router } from "express";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date(),
    service: "vyapar-backend",
  });
});

// Base API info endpoint
router.get("/api/v1", (_req, res) => {
  res.json({
    name: 'VyaparFlow API',
    version: '1.0.0',
    status: 'ok',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      clients: '/api/v1/clients',
      stock: '/api/v1/stock',
      bills: '/api/v1/bills'
    },
    documentation: {
      clients: 'Client management endpoints',
      stock: 'Stock/inventory management endpoints', 
      bills: 'Bill and payment management endpoints'
    }
  });
});

export default router;
