import { Hono } from 'hono';
import { Connection } from 'mongoose';
import { createConnection } from './db/connection';
import { createQueryLogger, QueryLogger } from './lib/query-logger';
import { createApiRoutes } from './routes/api';
import { createUiRoutes } from './routes/ui';

export interface Env {
  MONGODB_URI: string;
}

type Variables = {
  connection: Connection;
  queryLogger: QueryLogger;
};

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Middleware to set up database connection and query logger per request
app.use('*', async (c, next) => {
  const queryLogger = createQueryLogger();

  if (!c.env.MONGODB_URI) {
    return c.json(
      {
        error: 'Configuration error',
        message:
          'MONGODB_URI is not configured. Create a .dev.vars file with your MongoDB connection string.',
      },
      500
    );
  }

  const startTime = Date.now();

  let connectionResult;
  try {
    connectionResult = await createConnection(c.env.MONGODB_URI);
    queryLogger.log('connect', 'mongodb', {}, Date.now() - startTime);
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    return c.json(
      {
        error: 'Database connection failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      500
    );
  }

  c.set('connection', connectionResult.connection);
  c.set('queryLogger', queryLogger);

  try {
    await next();
  } finally {
    await connectionResult.close();
  }
});

// Mount API routes
const apiRoutes = createApiRoutes();
app.route('/api', apiRoutes);

// Mount UI routes
const uiRoutes = createUiRoutes();
app.route('/', uiRoutes);

export default app;
