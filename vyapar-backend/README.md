# VyaparFlow Backend

A comprehensive business management system backend built with Node.js, Express, and SQLite.

## Features

- Client management with outstanding tracking
- Inventory management with audit trails
- Bill creation and payment processing
- Real-time dashboard metrics
- SQLite database with transaction support
- Property-based testing for correctness

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: SQLite with better-sqlite3
- **Validation**: Zod schemas
- **Testing**: Vitest with fast-check for property-based testing

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Copy environment configuration:
```bash
cp .env.example .env
```

3. Build the project:
```bash
npm run build
```

4. Run database migrations:
```bash
npm run db:migrate
```

5. Seed development data (optional):
```bash
npm run db:seed
```

### Development

Start the development server:
```bash
npm run dev
```

Run tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

### Code Quality

Format code:
```bash
npm run format
```

Lint code:
```bash
npm run lint
```

Fix linting issues:
```bash
npm run lint:fix
```

## Project Structure

```
src/
├── controllers/     # API route handlers
├── services/        # Business logic layer
├── repositories/    # Data access layer
├── models/          # TypeScript interfaces and types
├── middleware/      # Express middleware
├── utils/           # Utility functions
├── database/        # Database connection and migrations
└── index.ts         # Application entry point

tests/               # Test files
config/              # Configuration files
```

## API Documentation

The API follows REST conventions and returns JSON responses. Full OpenAPI documentation will be available at `/api/docs` when the server is running.

## Database

The application uses SQLite for local data persistence. Database files (.db, .db-shm, .db-wal) are created automatically in the project root.

## Testing

The project uses a dual testing approach:
- **Unit tests** for specific functionality and edge cases
- **Property-based tests** for universal correctness properties

Property tests use fast-check library and run 100+ iterations per test to ensure robustness.