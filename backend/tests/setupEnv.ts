import "dotenv/config";
import { vi } from 'vitest';
// Runs before every test file: point the app at the test database.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/eventhub_test?schema=public';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret-that-is-at-least-32-characters-long';

// pdfkit's exports map trips up Vite's resolver in tests (works fine under real Node, verified manually);
// mock the module boundary since these tests cover registration behavior, not PDF rendering.
vi.mock('../src/services/ticketPdf.service', () => ({
  generateTicketPdf: vi.fn().mockResolvedValue(Buffer.from('fake-pdf-for-tests')),
}));
