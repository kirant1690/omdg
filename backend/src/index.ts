
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import dotenv from 'dotenv';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { prisma } from './lib/prisma.js';
import { mkdir, writeFile, unlink, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve, basename, extname } from 'node:path';
import { randomUUID } from 'node:crypto';

dotenv.config();

const app = Fastify({
  logger: true,
});

const googleClientId: string = process.env.GOOGLE_CLIENT_ID ?? '';
const jwtSecret: string = process.env.JWT_SECRET ?? '';

if (!googleClientId) {
  throw new Error('GOOGLE_CLIENT_ID is missing');
}

if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters');
}

const googleClient = new OAuth2Client(googleClientId);

const googleLoginSchema = z.object({
  idToken: z.string().min(1),
});

const textQuestionSchema = z.object({
  text: z.string().trim().min(1).max(500),
});

const questionHistoryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

type GooglePayload = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

const uploadDirectory = resolve(
  process.cwd(),
  'uploads',
  'questions'
);

const audioMimeTypes: Record<string, string> = {
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/webm': 'webm',
  'audio/3gpp': '3gp',
};

const playbackMimeTypes: Record<string, string> = {
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.webm': 'audio/webm',
  '.3gp': 'audio/3gpp',
};

async function startServer() {
  await app.register(helmet);

  await app.register(cors, {
    origin: true,
  });

  await app.register(jwt, {
    secret: jwtSecret,
    sign: {
      expiresIn: '7d',
    },
  });

  await app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024,
      files: 1,
    },
  });

  await prisma.$connect();

  // Root endpoint
  app.get('/', async () => ({
    service: 'OMDG API',
    status: 'RUNNING',
  }));

  // Health endpoint
  app.get('/health', async () => ({
    status: 'OK',
    message: 'OMDG backend is healthy',
  }));

  // Google login endpoint
  app.post('/auth/google', async (request, reply) => {
    const validation = googleLoginSchema.safeParse(request.body);

    if (!validation.success) {
      return reply.code(400).send({
        success: false,
        message: 'A valid Google ID token is required',
      });
    }

    let googlePayload: GooglePayload | undefined;

    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: validation.data.idToken,
        audience: googleClientId,
      }) as unknown as {
        getPayload: () => GooglePayload | undefined;
      };

      googlePayload = ticket.getPayload();
    } catch {
      return reply.code(401).send({
        success: false,
        message: 'Invalid Google ID token',
      });
    }

    if (
      !googlePayload?.sub ||
      !googlePayload.email ||
      googlePayload.email_verified !== true
    ) {
      return reply.code(401).send({
        success: false,
        message: 'Google account verification failed',
      });
    }

    try {
      let user = await prisma.user.findUnique({
        where: {
          googleId: googlePayload.sub,
        },
      });

      if (!user) {
        const existingEmailUser = await prisma.user.findUnique({
          where: {
            email: googlePayload.email,
          },
        });

        if (existingEmailUser) {
          user = await prisma.user.update({
            where: {
              id: existingEmailUser.id,
            },
            data: {
              googleId: googlePayload.sub,
              name: googlePayload.name ?? null,
              profileImageUrl: googlePayload.picture ?? null,
            },
          });
        } else {
          user = await prisma.user.create({
            data: {
              googleId: googlePayload.sub,
              email: googlePayload.email,
              name: googlePayload.name ?? null,
              profileImageUrl: googlePayload.picture ?? null,
            },
          });
        }
      }

      const token = app.jwt.sign({
        sub: user.id,
        email: user.email,
      });

      return reply.send({
        success: true,
        message: 'Google login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          profileImageUrl: user.profileImageUrl,
        },
      });
    } catch (error) {
      request.log.error(error);

      return reply.code(500).send({
        success: false,
        message: 'Unable to complete Google login',
      });
    }
  });

  // Get currently authenticated user
  app.get('/auth/me', async (request, reply) => {
    try {
      await request.jwtVerify();

      const payload = request.user as {
        sub: string;
      };

      const user = await prisma.user.findUnique({
        where: {
          id: payload.sub,
        },
        select: {
          id: true,
          email: true,
          name: true,
          profileImageUrl: true,
        },
      });

      if (!user) {
        return reply.code(404).send({
          success: false,
          message: 'User not found',
        });
      }

      return reply.send({
        success: true,
        user,
      });
    } catch {
      return reply.code(401).send({
        success: false,
        message: 'Invalid or expired authentication token',
      });
    }
  });

  // Get authenticated user's question history
  app.get('/questions', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({
        success: false,
        message: 'Authentication required',
      });
    }

    const payload = request.user as { sub: string };

    const validation = questionHistoryQuerySchema.safeParse(
      request.query
    );

    if (!validation.success) {
      return reply.code(400).send({
        success: false,
        message: 'Invalid question history limit',
      });
    }

    try {
      const questions = await prisma.question.findMany({
        where: {
          userId: payload.sub,
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: validation.data.limit,
        select: {
          id: true,
          type: true,
          text: true,
          durationSeconds: true,
          audioPath: true,
          status: true,
          createdAt: true,
        },
      });

      const formattedQuestions = questions.map((question) => ({
        id: question.id,
        type: question.type,
        text: question.text,
        durationSeconds: question.durationSeconds,
        audioAvailable: Boolean(question.audioPath),
        status: question.status,
        createdAt: question.createdAt,
      }));

      return reply.send({
        success: true,
        count: formattedQuestions.length,
        questions: formattedQuestions,
      });
    } catch (error) {
      request.log.error(error);

      return reply.code(500).send({
        success: false,
        message: 'Unable to retrieve question history',
      });
    }
  });

  // Submit a text question
  app.post('/questions/text', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({
        success: false,
        message: 'Authentication required',
      });
    }

    const payload = request.user as { sub: string };
    const validation = textQuestionSchema.safeParse(request.body);

    if (!validation.success) {
      return reply.code(400).send({
        success: false,
        message: 'Question must contain between 1 and 500 characters',
      });
    }

    try {
      const question = await prisma.question.create({
        data: {
          userId: payload.sub,
          type: 'TEXT',
          text: validation.data.text,
        },
        select: {
          id: true,
          type: true,
          text: true,
          status: true,
          createdAt: true,
        },
      });

      return reply.code(201).send({
        success: true,
        message: 'Question submitted successfully',
        question,
      });
    } catch (error) {
      request.log.error(error);

      return reply.code(500).send({
        success: false,
        message: 'Unable to submit question',
      });
    }
  });

  // Submit a voice question
  app.post('/questions/voice', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({
        success: false,
        message: 'Authentication required',
      });
    }

    const payload = request.user as { sub: string };

    let upload;

    try {
      upload = await request.file({
        limits: {
          fileSize: 10 * 1024 * 1024,
          files: 1,
        },
      });
    } catch {
      return reply.code(400).send({
        success: false,
        message: 'Invalid audio upload or file exceeds 10 MB',
      });
    }

    if (!upload) {
      return reply.code(400).send({
        success: false,
        message: 'Audio recording is required',
      });
    }

    const extension = audioMimeTypes[upload.mimetype];

    if (!extension) {
      return reply.code(400).send({
        success: false,
        message: 'Unsupported audio format',
      });
    }

    let audioBuffer: Buffer;

    try {
      audioBuffer = await upload.toBuffer();
    } catch {
      return reply.code(400).send({
        success: false,
        message: 'Audio file is too large or invalid',
      });
    }

    const durationField = upload.fields?.durationSeconds;

    const durationValue =
      durationField && 'value' in durationField
        ? durationField.value
        : undefined;

    const durationSeconds = Number(durationValue);

    if (
      !Number.isInteger(durationSeconds) ||
      durationSeconds < 1 ||
      durationSeconds > 60
    ) {
      return reply.code(400).send({
        success: false,
        message: 'Voice duration must be between 1 and 60 seconds',
      });
    }

    const filename = `${randomUUID()}.${extension}`;
    const audioPath = `uploads/questions/${filename}`;
    const fullPath = resolve(uploadDirectory, filename);

    try {
      await mkdir(uploadDirectory, { recursive: true });
      await writeFile(fullPath, audioBuffer, { flag: 'wx' });

      const question = await prisma.question.create({
        data: {
          userId: payload.sub,
          type: 'VOICE',
          audioPath,
          durationSeconds,
        },
        select: {
          id: true,
          type: true,
          durationSeconds: true,
          status: true,
          createdAt: true,
        },
      });

      return reply.code(201).send({
        success: true,
        message: 'Voice question submitted successfully',
        question,
      });
    } catch (error) {
      try {
        await unlink(fullPath);
      } catch {
        // File may not have been created.
      }

      request.log.error(error);

      return reply.code(500).send({
        success: false,
        message: 'Unable to submit voice question',
      });
    }
  });

  // Retrieve and play a voice question
  app.get('/questions/:id/audio', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({
        success: false,
        message: 'Authentication required',
      });
    }

    const payload = request.user as { sub: string };
    const { id } = request.params as { id: string };

    try {
      const question = await prisma.question.findFirst({
        where: {
          id,
          userId: payload.sub,
          type: 'VOICE',
        },
        select: {
          audioPath: true,
        },
      });

      if (!question?.audioPath) {
        return reply.code(404).send({
          success: false,
          message: 'Voice question not found',
        });
      }

      const filename = basename(question.audioPath);
      const fullPath = resolve(uploadDirectory, filename);

      let fileStats;

      try {
        fileStats = await stat(fullPath);
      } catch {
        return reply.code(404).send({
          success: false,
          message: 'Audio file not found',
        });
      }

      if (!fileStats.isFile()) {
        return reply.code(404).send({
          success: false,
          message: 'Audio file not found',
        });
      }

      const extension = extname(filename).toLowerCase();
      const contentType = playbackMimeTypes[extension];

      if (!contentType) {
        return reply.code(415).send({
          success: false,
          message: 'Unsupported audio format',
        });
      }

      reply
        .header('Content-Type', contentType)
        .header('Content-Length', fileStats.size)
        .header('Cache-Control', 'private, no-store');

      return reply.send(createReadStream(fullPath));
    } catch (error) {
      request.log.error(error);

      return reply.code(500).send({
        success: false,
        message: 'Unable to retrieve voice recording',
      });
    }
  });

  app.addHook('onClose', async () => {
    await prisma.$disconnect();
  });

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
