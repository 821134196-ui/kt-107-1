const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

let dbInstance = null;
let dbPath = null;
let SQL = null;

function saveDatabase(db) {
  if (db && dbPath) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

function createWrapper(db) {
  const wrapper = {
    _db: db,

    exec(sql) {
      db.exec(sql);
      saveDatabase(db);
    },

    pragma(sql) {
      return this;
    },

    prepare(sql) {
      return {
        run(...params) {
          const stmt = db.prepare(sql);
          stmt.run(params);
          stmt.free();
          saveDatabase(db);
          return { changes: db.getRowsModified() };
        },

        get(...params) {
          const stmt = db.prepare(sql);
          if (params && params.length > 0) {
            stmt.bind(params);
          }
          let result = null;
          if (stmt.step()) {
            result = stmt.getAsObject();
          }
          stmt.free();
          return result;
        },

        all(...params) {
          const stmt = db.prepare(sql);
          if (params && params.length > 0) {
            stmt.bind(params);
          }
          const results = [];
          while (stmt.step()) {
            results.push(stmt.getAsObject());
          }
          stmt.free();
          return results;
        },
      };
    },
  };

  return wrapper;
}

async function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  if (!SQL) {
    SQL = await initSqlJs();
  }

  const dataDir = path.join(__dirname, '..', '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  dbPath = path.join(dataDir, 'pet-hospital.db');

  let db;
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
    saveDatabase(db);
  }

  dbInstance = createWrapper(db);

  try {
    const columns = db.exec('PRAGMA table_info(checkins)');
    const hasMissCount = columns.length > 0 && columns[0].values.some(col => col[1] === 'miss_count');
    if (!hasMissCount) {
      db.exec('ALTER TABLE checkins ADD COLUMN miss_count INTEGER NOT NULL DEFAULT 0');
      saveDatabase(db);
    }
  } catch (e) {
  }

  return dbInstance;
}

function getDbSync() {
  if (dbInstance) {
    return dbInstance;
  }
  throw new Error('Database not initialized. Call getDb() first.');
}

module.exports = {
  getDb,
  getDbSync,
};
