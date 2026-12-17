/**
 * Server entry point: open the database, build the app and listen.
 * Run with `npm run dev` (auto-restart) or `npm start`.
 */
import { openDatabase, DEFAULT_DB_FILE } from './db.js';
import { createTaskRepository } from './tasksRepository.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3000;

const dbFile = DEFAULT_DB_FILE;
const db = openDatabase(dbFile);
const repository = createTaskRepository(db);
const app = createApp({ repository });

const server = app.listen(PORT, () => {
  console.log('');
  console.log('  Daymark API is ready');
  console.log(`  Database : ${dbFile}`);
  console.log(`  API      : http://localhost:${PORT}/api/tasks`);
  console.log('  Dev UI   : http://localhost:5173  (npm run dev starts both)');
  console.log('');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Stop the other process or start with another port, e.g. PORT=4000 npm start`
    );
  } else {
    console.error('Failed to start the server:', err.message);
  }
  process.exit(1);
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nReceived ${signal}. Closing the HTTP server and database...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // The database may already be closed; nothing useful to do here.
    }
    process.exit(0);
  });
  // Do not let a slow client keep the process alive forever.
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
