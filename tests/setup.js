process.env.NODE_ENV = 'test';
process.env.PORT = process.env.PORT ?? '3001';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/next_support_test';
process.env.N8N_WEBHOOK_RAG_URL =
  process.env.N8N_WEBHOOK_RAG_URL ?? 'http://localhost:5678/webhook/rag-asistente';
process.env.N8N_WEBHOOK_INDEX_URL =
  process.env.N8N_WEBHOOK_INDEX_URL ?? 'http://localhost:5678/webhook/indexar-articulos';
process.env.N8N_WEBHOOK_AUTH_TOKEN =
  process.env.N8N_WEBHOOK_AUTH_TOKEN ?? 'test-n8n-webhook-token-with-at-least-32-characters';
process.env.N8N_TIMEOUT_MS = process.env.N8N_TIMEOUT_MS ?? '5000';
process.env.RAG_SIMILARITY_THRESHOLD = process.env.RAG_SIMILARITY_THRESHOLD ?? '0.68';
process.env.RAG_TOP_K = process.env.RAG_TOP_K ?? '5';
process.env.INTERNAL_API_TOKEN =
  process.env.INTERNAL_API_TOKEN ?? 'test-internal-token-with-at-least-32-characters';
process.env.TRUST_PROXY_HOPS = process.env.TRUST_PROXY_HOPS ?? '1';
process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? 'secreto-jwt-de-pruebas-con-mas-de-32-caracteres';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1h';
process.env.BCRYPT_ROUNDS = process.env.BCRYPT_ROUNDS ?? '8';
