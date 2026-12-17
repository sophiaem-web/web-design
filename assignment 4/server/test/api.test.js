/**
 * API integration tests.
 *
 * Each test suite gets a fresh database (in-memory, or a temporary file for
 * the persistence test) and drives the real Express app over HTTP with
 * supertest. Run with `npm test` from the project root.
 */
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { openDatabase } from '../src/db.js';
import { createTaskRepository } from '../src/tasksRepository.js';
import { createApp } from '../src/app.js';

function makeTestApp(db = openDatabase(':memory:')) {
  const repository = createTaskRepository(db);
  // No client build and no log lines during tests.
  const app = createApp({ repository, clientDist: null, logger: null });
  return { app, db, repository };
}

describe('Daymark API', () => {
  let app;
  let db;

  beforeEach(() => {
    ({ app, db } = makeTestApp());
  });

  test('GET /api/health reports the service is up', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.deepEqual(res.body, { status: 'ok', service: 'daymark-api' });
  });

  test('GET /api/tasks starts with an empty list', async () => {
    const res = await request(app).get('/api/tasks').expect(200);
    assert.deepEqual(res.body, { data: [], count: 0 });
  });

  test('POST /api/tasks creates an active task with a trimmed, single-line title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: '  Draft   the   lab report \n ' })
      .expect(201);

    assert.equal(res.headers.location, `/api/tasks/${res.body.data.id}`);
    assert.match(res.body.data.title, /^Draft the lab report$/);
    assert.equal(res.body.data.completed, false);
    assert.equal(typeof res.body.data.createdAt, 'string');
    assert.equal(res.body.data.createdAt, res.body.data.updatedAt);

    const list = await request(app).get('/api/tasks').expect(200);
    assert.equal(list.body.count, 1);
    assert.equal(list.body.data[0].title, 'Draft the lab report');
  });

  test('POST /api/tasks rejects missing, blank and whitespace-only titles', async () => {
    for (const body of [{}, { title: '' }, { title: '   \t\n  ' }, { title: 42 }, { title: null }]) {
      const res = await request(app).post('/api/tasks').send(body).expect(400);
      assert.match(res.body.error, /Title (cannot be blank|must be a string)/);
    }

    const list = await request(app).get('/api/tasks').expect(200);
    assert.equal(list.body.count, 0, 'invalid requests must not change the stored list');
  });

  test('POST /api/tasks accepts 120 characters and rejects 121', async () => {
    const ok = await request(app).post('/api/tasks').send({ title: 'a'.repeat(120) }).expect(201);
    assert.equal(ok.body.data.title.length, 120);

    const tooLong = await request(app).post('/api/tasks').send({ title: 'a'.repeat(121) }).expect(400);
    assert.equal(tooLong.body.error, 'Title must be 120 characters or fewer.');

    const list = await request(app).get('/api/tasks').expect(200);
    assert.equal(list.body.count, 1);
  });

  test('PATCH /api/tasks/:id renames a task without changing its status', async () => {
    const created = await request(app).post('/api/tasks').send({ title: 'Old title' }).expect(201);
    const id = created.body.data.id;

    const renamed = await request(app)
      .patch(`/api/tasks/${id}`)
      .send({ title: '  New   title  ' })
      .expect(200);

    assert.equal(renamed.body.data.id, id);
    assert.equal(renamed.body.data.title, 'New title');
    assert.equal(renamed.body.data.completed, false);
  });

  test('PATCH /api/tasks/:id toggles completion in both directions', async () => {
    const created = await request(app).post('/api/tasks').send({ title: 'Walk the dog' }).expect(201);
    const id = created.body.data.id;

    const done = await request(app).patch(`/api/tasks/${id}`).send({ completed: true }).expect(200);
    assert.equal(done.body.data.completed, true);
    assert.equal(done.body.data.title, 'Walk the dog');

    const active = await request(app).patch(`/api/tasks/${id}`).send({ completed: false }).expect(200);
    assert.equal(active.body.data.completed, false);
  });

  test('PATCH /api/tasks/:id updates title and completed together', async () => {
    const created = await request(app).post('/api/tasks').send({ title: 'One' }).expect(201);
    const res = await request(app)
      .patch(`/api/tasks/${created.body.data.id}`)
      .send({ title: 'Two', completed: true })
      .expect(200);

    assert.equal(res.body.data.title, 'Two');
    assert.equal(res.body.data.completed, true);
  });

  test('PATCH validates the body and the id', async () => {
    const created = await request(app).post('/api/tasks').send({ title: 'Keep me' }).expect(201);
    const id = created.body.data.id;

    await request(app).patch(`/api/tasks/${id}`).send({ title: '   ' }).expect(400);
    await request(app).patch(`/api/tasks/${id}`).send({ title: 123 }).expect(400);
    await request(app).patch(`/api/tasks/${id}`).send({ completed: 'yes' }).expect(400);
    await request(app).patch(`/api/tasks/${id}`).send({}).expect(400);
    await request(app).patch(`/api/tasks/${id}`).send({ priority: 'high' }).expect(400);
    await request(app).patch('/api/tasks/abc').send({ title: 'Nope' }).expect(400);
    await request(app).patch('/api/tasks/0').send({ title: 'Nope' }).expect(400);
    await request(app).patch('/api/tasks/99999').send({ title: 'Nope' }).expect(404);

    const list = await request(app).get('/api/tasks').expect(200);
    assert.equal(list.body.data[0].title, 'Keep me', 'failed patches must not alter the row');
    assert.equal(list.body.data[0].completed, false);
  });

  test('DELETE /api/tasks/:id removes the task and a second delete returns 404', async () => {
    const a = await request(app).post('/api/tasks').send({ title: 'Keep' }).expect(201);
    const b = await request(app).post('/api/tasks').send({ title: 'Remove' }).expect(201);

    await request(app).delete(`/api/tasks/${b.body.data.id}`).expect(204);
    await request(app).delete(`/api/tasks/${b.body.data.id}`).expect(404);
    await request(app).delete('/api/tasks/abc').expect(400);

    const list = await request(app).get('/api/tasks').expect(200);
    assert.deepEqual(
      list.body.data.map((task) => task.title),
      ['Keep']
    );
    assert.equal(list.body.data[0].id, a.body.data.id);
  });

  test('malformed JSON and unknown routes return JSON errors', async () => {
    const badJson = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title": "unterminated"')
      .expect(400);
    assert.equal(badJson.body.error, 'Request body must be valid JSON.');

    const missing = await request(app).get('/api/does-not-exist').expect(404);
    assert.match(missing.body.error, /Route GET \/api\/does-not-exist was not found\./);
  });

  test('tasks are still there after the database is closed and reopened', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'daymark-test-'));
    const file = path.join(dir, 'tasks.db');

    try {
      // First "server run": create three tasks, complete one, delete another.
      let dbRun = openDatabase(file);
      let run = makeTestApp(dbRun);

      const t1 = await request(run.app).post('/api/tasks').send({ title: 'Buy milk' }).expect(201);
      const t2 = await request(run.app).post('/api/tasks').send({ title: 'Book dentist' }).expect(201);
      const t3 = await request(run.app).post('/api/tasks').send({ title: 'Delete me' }).expect(201);

      await request(run.app)
        .patch(`/api/tasks/${t2.body.data.id}`)
        .send({ title: 'Book dentist appointment', completed: true })
        .expect(200);
      await request(run.app).delete(`/api/tasks/${t3.body.data.id}`).expect(204);

      dbRun.close();

      // Second "server run": a brand-new connection to the same file.
      let dbAgain = openDatabase(file);
      let again = makeTestApp(dbAgain);
      const list = await request(again.app).get('/api/tasks').expect(200);

      assert.equal(list.body.count, 2);
      assert.deepEqual(
        list.body.data.map((task) => ({
          id: task.id,
          title: task.title,
          completed: task.completed,
        })),
        [
          { id: t2.body.data.id, title: 'Book dentist appointment', completed: true },
          { id: t1.body.data.id, title: 'Buy milk', completed: false },
        ]
      );
      dbAgain.close();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
