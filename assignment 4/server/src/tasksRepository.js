/**
 * Task repository: every SQL statement lives here.
 *
 * Routes speak JSON with `completed: true/false`; SQLite stores 0/1.
 * Mapping in one place keeps that difference out of the HTTP layer.
 */

function toTask(row) {
  return {
    id: row.id,
    title: row.title,
    completed: row.completed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createTaskRepository(db) {
  const listStmt = db.prepare(
    'SELECT id, title, completed, created_at, updated_at FROM tasks ORDER BY id DESC'
  );
  const getStmt = db.prepare(
    'SELECT id, title, completed, created_at, updated_at FROM tasks WHERE id = ?'
  );
  const insertStmt = db.prepare("INSERT INTO tasks (title, completed) VALUES (?, 0)");
  const updateStmt = db.prepare(
    `UPDATE tasks
        SET title = ?,
            completed = ?,
            updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?`
  );
  const deleteStmt = db.prepare('DELETE FROM tasks WHERE id = ?');

  return {
    list() {
      return listStmt.all().map(toTask);
    },

    findById(id) {
      const row = getStmt.get(id);
      return row ? toTask(row) : null;
    },

    create(title) {
      const result = insertStmt.run(title);
      return this.findById(Number(result.lastInsertRowid));
    },

    /**
     * Partial update. Any field left undefined keeps its stored value.
     * Returns null when the task does not exist.
     */
    update(id, changes) {
      const current = this.findById(id);
      if (!current) return null;

      const nextTitle = changes.title !== undefined ? changes.title : current.title;
      const nextCompleted =
        changes.completed !== undefined ? changes.completed : current.completed;

      updateStmt.run(nextTitle, nextCompleted ? 1 : 0, id);
      return this.findById(id);
    },

    remove(id) {
      return deleteStmt.run(id).changes > 0;
    },
  };
}
