import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { corsOrigins, env } from './config/env.js';
import { openApiSpec } from './docs/openapi.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';
import { limitadorApi } from './middlewares/rateLimit.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { securityHeaders } from './middlewares/securityHeaders.js';
import routes from './routes/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

  app.use(securityHeaders);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || corsOrigins.includes('*') || corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: false,
    }),
  );
  app.use(requestLogger);
  app.use(express.json({ limit: '1mb' }));

  // La raiz no es parte de la API: lleva a la documentacion en vez de un 404.
  app.get('/', (_req, res) => {
    res.redirect(302, '/api/docs');
  });

  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      customSiteTitle: 'Next Support API',
      swaggerOptions: { persistAuthorization: true },
    }),
  );

  // El limitador se aplica despues de la documentacion para no contar sus assets.
  app.use('/api', limitadorApi);
  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export const app = createApp();

export default app;
