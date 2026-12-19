const { PGlite } = require('@electric-sql/pglite');
const { Pool } = require('pg');

function openDatabase() {
  if (process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    return {
      async query(sql, parameters) {
        const result = await pool.query(sql, parameters);
        return { rows: result.rows };
      },
      async executeScript(sql) { await pool.query(sql); },
      close: () => pool.end(),
    };
  }

  const postgres = new PGlite(process.env.PGLITE_DIR ?? '.pgdata');
  return {
    query: (sql, parameters) => postgres.query(sql, parameters),
    async executeScript(sql) { await postgres.exec(sql); },
    close: () => postgres.close(),
  };
}

module.exports = { openDatabase };
