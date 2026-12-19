import { PGlite } from '@electric-sql/pglite';
import { Pool, QueryResultRow } from 'pg';
import type { SqlClient } from './estimate-repository';

export interface Database extends SqlClient {
  executeScript(sql: string): Promise<void>;
  close(): Promise<void>;
}

export function openDatabase(): Database {
  if (process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    return {
      async query<Row>(sql: string, parameters: unknown[]) {
        const result = await pool.query<Row & QueryResultRow>(sql, parameters);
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
