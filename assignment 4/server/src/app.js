/**
 * Express application factory.
 *
 * createApp() takes its collaborators as arguments (repository, logger,
 * clientDist) so the same app can be used by the real server, by the tests
 * with an in-memory database, and later to serve the built Vue SPA.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { parseTaskId, validateTitle, TITLE_MAX_LENGTH } from './validation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export function createApp({
  repository,
  clientDist = DEFAULT_CLIENT_DIST,
  logger = console.log,
}) {
  if (!repository) throw new Error('createApp requires a task repository');

  const app = express();
  app.disable('x-powered-by');

  // Small request logger: one line per response, useful while testing.
  app.use((req, res, next) => {
    const startedAt = process.hrtime.bigint();
    res.on('finish', () => {
      if (!logger) return;
      const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
      logger(`[api] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms.toFixed(1)} ms)`);
    });
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // -------------------------------------------------------------------------
  // Health check
  // -------------------------------------------------------------------------
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'daymark-api' });
  });

  // -------------------------------------------------------------------------
  // GET /api/tasks — all tasks, newest first
  // -------------------------------------------------------------------------
  app.get('/api/tasks', (req, res) => {
    const tasks = repository.list();
    res.json({ data: tasks, count: tasks.length });
  });

  // -------------------------------------------------------------------------
  // POST /api/tasks — create an active task
  // -------------------------------------------------------------------------
  app.post('/api/tasks', (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }

    const result = validateTitle(req.body.title);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const task = repository.create(result.title);
    res.status(201).location(`/api/tasks/${task.id}`).json({ data: task });
  });

  // -------------------------------------------------------------------------
  // PATCH /api/tasks/:id — rename and/or change completion state
  // -------------------------------------------------------------------------
  app.patch('/api/tasks/:id', (req, res) => {
    const id = parseTaskId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Task id must be a positive integer.' });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }

    const keys = Object.keys(req.body);
    if (keys.length === 0) {
      return res.status(400).json({
        error: 'Provide at least one field to update: title or completed.',
      });
    }

    const unknownKey = keys.find((key) => key !== 'title' && key !== 'completed');
    if (unknownKey) {
      return res.status(400).json({
        error: `Unknown field "${unknownKey}". Only title and completed can be updated.`,
      });
    }

    const changes = {};

    if ('title' in req.body) {
      const result = validateTitle(req.body.title);
      if (result.error) {
        return res.status(400).json({ error: result.error });
      }
      changes.title = result.title;
    }

    if ('completed' in req.body) {
      if (typeof req.body.completed !== 'boolean') {
        return res.status(400).json({ error: 'completed must be true or false.' });
      }
      changes.completed = req.body.completed;
    }

    const task = repository.update(id, changes);
    if (!task) {
      return res.status(404).json({ error: `Task ${id} was not found.` });
    }

    res.json({ data: task });
  });

  // -------------------------------------------------------------------------
  // DELETE /api/tasks/:id — permanently remove a task
  // -------------------------------------------------------------------------
  app.delete('/api/tasks/:id', (req, res) => {
    const id = parseTaskId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Task id must be a positive integer.' });
    }

    const removed = repository.remove(id);
    if (!removed) {
      return res.status(404).json({ error: `Task ${id} was not found.` });
    }

    res.status(204).end();
  });

  // -------------------------------------------------------------------------
  // Built SPA (after `npm run build`) served from the same origin
  // -------------------------------------------------------------------------
  // `clientDist: null` disables static serving (useful in API tests).
  const indexHtml = clientDist ? path.join(clientDist, 'index.html') : null;
  const hasBuiltClient = Boolean(indexHtml && fs.existsSync(indexHtml));

  if (hasBuiltClient) {
    app.use(express.static(clientDist));
  }

  // Unknown API routes always answer with JSON, never with index.html.
  app.use('/api', (req, res) => {
    res.status(404).json({
      error: `Route ${req.method} ${req.originalUrl} was not found.`,
    });
  });

  if (hasBuiltClient) {
    app.get('*', (req, res) => res.sendFile(indexHtml));
  }

  app.use((req, res) => {
    res.status(404).json({
      error: `Route ${req.method} ${req.originalUrl} was not found.`,
    });
  });

  // -------------------------------------------------------------------------
  // Central error handler: malformed JSON, oversized bodies, unexpected errors
  // -------------------------------------------------------------------------
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request body is too large.' });
    }

    console.error('[api] Unexpected error:', err);
    res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  });

  return app;
}

export { TITLE_MAX_LENGTH };
