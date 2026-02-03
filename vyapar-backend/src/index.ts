import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import healthRoutes from "./routes/health.routes";
import clientRoutes from "./routes/client.routes";
import stockRoutes from "./routes/stock.routes";
import billRoutes from "./routes/bill.routes";
import { initializeDatabase } from './database/connection';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env['PORT'] ?? 3002;
const API_PREFIX = process.env['API_PREFIX'] ?? '/api/v1';

// Basic middleware
app.use(helmet());
app.use(
  cors({
    origin: [
      'http://localhost:8080',
      'http://localhost:8081', 
      'http://localhost:8082',
      'http://localhost:8083',
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5174'
    ],
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Routes
app.use("/", healthRoutes);
app.use(`${API_PREFIX}/clients`, clientRoutes);
app.use(`${API_PREFIX}/stock`, stockRoutes);
app.use(`${API_PREFIX}/bills`, billRoutes);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'vyapar-backend',
  });
});

// Initialize database and start server
async function startServer() {
  try {
    // Initialize database connection
    await initializeDatabase();
    console.log('Database connected successfully');

    // Start server
    app.listen(PORT, () => {
      console.log(`VyaparFlow Backend server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
      console.log(`API endpoints: http://localhost:${PORT}${API_PREFIX}`);
      console.log(`Client API: http://localhost:${PORT}${API_PREFIX}/clients`);
      console.log(`Stock API: http://localhost:${PORT}${API_PREFIX}/stock`);
      console.log(`Bills API: http://localhost:${PORT}${API_PREFIX}/bills`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export default app;
