import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { env } from './config/env.js';
import { typeDefs } from './graphql/schema.js';
import { resolvers } from './graphql/resolvers.js';
import { logger } from './utils/logger.js';
import { db } from './database/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '..', 'public');
const sessions = new Map();

const getSessionIdFromRequest = (req) => {
  const rawCookie = req.headers.cookie ?? '';
  const cookie = rawCookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith('sessionId='));

  if (!cookie) return null;
  return decodeURIComponent(cookie.split('=')[1]);
};

const getSessionFromRequest = (req) => {
  const sessionId = getSessionIdFromRequest(req);
  if (!sessionId) return null;
  return sessions.get(sessionId) ?? null;
};

const clearSessionCookie = (res) => {
  res.setHeader(
    'Set-Cookie',
    'sessionId=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
  );
};

export const createApp = async () => {
  const app = express();
  const apollo = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: env.graphqlIntrospection,
    formatError(formattedError, error) {
      logger.error(
        { err: error, graphqlError: formattedError.message },
        'GraphQL error',
      );
      return {
        ...formattedError,
        extensions: { code: error.extensions?.code ?? 'INTERNAL_SERVER_ERROR' },
      };
    },
  });
  await apollo.start();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: env.rateLimitMax,
      standardHeaders: 'draft-7',
    }),
  );
  app.use(express.static(publicDir));
  app.get('/', (_req, res) => res.sendFile(path.join(publicDir, 'index.html')));
  app.get('/login', (req, res) => {
    const session = getSessionFromRequest(req);
    if (session) {
      const target =
        session.role === 'Student'
          ? '/portal'
          : session.role === 'Admin'
            ? '/admin'
            : '/faculty';
      return res.redirect(target);
    }
    return res.sendFile(path.join(publicDir, 'login.html'));
  });
  app.get('/portal', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Student') {
      return res.redirect('/login');
    }
    return res.sendFile(path.join(publicDir, 'student-dashboard.html'));
  });
  app.get('/profile', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Student') {
      return res.redirect('/login');
    }
    return res.sendFile(path.join(publicDir, 'student-profile.html'));
  });
  app.get('/faculty', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Staff Faculty') {
      return res.redirect('/login');
    }
    return res.sendFile(path.join(publicDir, 'faculty-dashboard.html'));
  });
  app.get('/admin', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Admin') {
      return res.redirect('/login');
    }
    return res.sendFile(path.join(publicDir, 'admin-dashboard.html'));
  });
  app.post('/api/login', (req, res) => {
    const { role, userId, password } = req.body ?? {};

    if (!role || !userId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Role, userId and password are required.',
      });
    }

    const user = db
      .prepare(
        'SELECT id, role, user_id AS userId, full_name AS fullName, email, phone, address, profile_pic AS profilePic FROM users WHERE role = ? AND user_id = ? AND password = ?',
      )
      .get(role, userId, password);

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid credentials.' });
    }

    const sessionId = crypto.randomUUID();
    sessions.set(sessionId, {
      id: user.id,
      role: user.role,
      userId: user.userId,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      address: user.address,
      profilePic: user.profilePic,
    });

    res.setHeader(
      'Set-Cookie',
      `sessionId=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600`,
    );

    return res.status(200).json({
      success: true,
      redirect:
        user.role === 'Student'
          ? '/portal'
          : user.role === 'Admin'
            ? '/admin'
            : '/faculty',
      user: {
        id: user.id,
        role: user.role,
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        address: user.address,
        profilePic: user.profilePic,
      },
    });
  });
  app.get('/api/me', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    return res.status(200).json({ success: true, user: session });
  });
  app.get('/api/admin/members', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Admin') {
      return res
        .status(403)
        .json({ success: false, message: 'Admin access required.' });
    }

    const rows = db
      .prepare(
        'SELECT id, role, user_id AS userId, full_name AS fullName, email, phone, address, profile_pic AS profilePic FROM users WHERE role IN (\'Student\', \'Staff Faculty\') ORDER BY role, full_name',
      )
      .all();

    return res.status(200).json({
      success: true,
      students: rows.filter((row) => row.role === 'Student'),
      staff: rows.filter((row) => row.role === 'Staff Faculty'),
    });
  });
  app.post('/api/admin/members', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Admin') {
      return res
        .status(403)
        .json({ success: false, message: 'Admin access required.' });
    }

    const {
      role,
      user_id,
      password,
      full_name,
      email,
      phone,
      address,
      profile_pic,
    } = req.body ?? {};
    if (!role || !user_id || !password || !full_name) {
      return res
        .status(400)
        .json({ success: false, message: 'Required fields missing.' });
    }

    let result;
    try {
      result = db
        .prepare(
          'INSERT INTO users (role, user_id, password, full_name, email, phone, address, profile_pic) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          role,
          user_id,
          password,
          full_name,
          email ?? null,
          phone ?? null,
          address ?? null,
          profile_pic ?? null,
        );
    } catch (error) {
      if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({
          success: false,
          message: 'A member with this user ID already exists.',
        });
      }
      throw error;
    }

    const member = db
      .prepare(
        'SELECT id, role, user_id AS userId, full_name AS fullName, email, phone, address, profile_pic AS profilePic FROM users WHERE id = ?',
      )
      .get(result.lastInsertRowid);

    return res.status(200).json({ success: true, member });
  });
  app.put('/api/admin/members/:id', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Admin') {
      return res
        .status(403)
        .json({ success: false, message: 'Admin access required.' });
    }

    const memberId = Number(req.params.id);
    const {
      role,
      user_id,
      password,
      full_name,
      email,
      phone,
      address,
      profile_pic,
    } = req.body ?? {};
    const existing = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(memberId);
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: 'Member not found.' });
    }

    db.prepare(
      'UPDATE users SET role = ?, user_id = ?, password = ?, full_name = ?, email = ?, phone = ?, address = ?, profile_pic = ? WHERE id = ?',
    ).run(
      role ?? existing.role,
      user_id ?? existing.user_id,
      password ?? existing.password,
      full_name ?? existing.full_name,
      email ?? existing.email,
      phone ?? existing.phone,
      address ?? existing.address,
      profile_pic ?? existing.profile_pic,
      memberId,
    );

    const member = db
      .prepare(
        'SELECT id, role, user_id AS userId, full_name AS fullName, email, phone, address, profile_pic AS profilePic FROM users WHERE id = ?',
      )
      .get(memberId);

    return res.status(200).json({ success: true, member });
  });
  app.delete('/api/admin/members/:id', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Admin') {
      return res
        .status(403)
        .json({ success: false, message: 'Admin access required.' });
    }

    const memberId = Number(req.params.id);
    const result = db
      .prepare(
        'DELETE FROM users WHERE id = ? AND role IN (\'Student\', \'Staff Faculty\')',
      )
      .run(memberId);

    if (!result.changes) {
      return res
        .status(404)
        .json({ success: false, message: 'Member not found.' });
    }

    return res.status(200).json({ success: true, deletedId: memberId });
  });
  app.get('/api/profile', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Student') {
      return res
        .status(403)
        .json({ success: false, message: 'Student access required.' });
    }

    const user = db
      .prepare(
        'SELECT id, role, user_id AS userId, full_name AS fullName, email, phone, address, profile_pic AS profilePic FROM users WHERE id = ?',
      )
      .get(session.id);

    return res.status(200).json({ success: true, user });
  });
  app.put('/api/profile', (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'Student') {
      return res
        .status(403)
        .json({ success: false, message: 'Student access required.' });
    }

    const { full_name, email, phone, address, profile_pic } = req.body ?? {};
    if (!full_name) {
      return res
        .status(400)
        .json({ success: false, message: 'Full name is required.' });
    }

    db.prepare(
      'UPDATE users SET full_name = ?, email = ?, phone = ?, address = ?, profile_pic = ? WHERE id = ?',
    ).run(
      full_name,
      email ?? null,
      phone ?? null,
      address ?? null,
      profile_pic ?? null,
      session.id,
    );

    const user = db
      .prepare(
        'SELECT id, role, user_id AS userId, full_name AS fullName, email, phone, address, profile_pic AS profilePic FROM users WHERE id = ?',
      )
      .get(session.id);

    const sessionId = getSessionIdFromRequest(req);
    if (sessionId) {
      sessions.set(sessionId, {
        ...session,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        address: user.address,
        profilePic: user.profilePic,
      });
    }

    return res.status(200).json({ success: true, user });
  });
  app.post('/api/logout', (req, res) => {
    const sessionId = getSessionIdFromRequest(req);
    if (sessionId) {
      sessions.delete(sessionId);
    }

    clearSessionCookie(res);
    return res.status(200).json({ success: true, redirect: '/login' });
  });
  app.get('/logout', (req, res) => {
    const sessionId = getSessionIdFromRequest(req);
    if (sessionId) {
      sessions.delete(sessionId);
    }

    clearSessionCookie(res);
    return res.redirect('/login');
  });
  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok' }));
  app.use('/graphql', expressMiddleware(apollo));
  app.use((error, req, res, _next) => {
    logger.error({ err: error, path: req.path }, 'Unhandled HTTP error');
    res.status(500).json({ error: 'Internal server error' });
  });
  return { app, apollo };
};
