
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import dotenv from 'dotenv';

dotenv.config();

const app = Fastify({
  logger: true,
});

async function startServer() {
  await app.register(helmet);

  await app.register(cors, {
    origin: true,
  });

  app.get('/', async () => ({
    service: 'OMDG API',
    status: 'RUNNING',
  }));

  app.get('/health', async () => ({
    status: 'OK',
    message: 'OMDG backend is healthy',
  }));

  const port = Number(process.env.PORT || 3000);

  await app.listen({
    port,
    host: '0.0.0.0',
  });
}

startServer().catch((error) => {
  app.log.error(error);
  process.exit(1);
});
