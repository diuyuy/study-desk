import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import path from "node:path";
import { Pool } from "pg";

export default async function setup() {
  config({ path: ".env.test", quiet: true });

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set in .env.test");
  }

  const pool = new Pool({ connectionString, max: 1 });

  try {
    await pool.query("CREATE EXTENSION IF NOT EXISTS pg_trgm");
    await pool.query("CREATE EXTENSION IF NOT EXISTS btree_gin");

    const db = drizzle({ client: pool });
    await migrate(db, {
      migrationsFolder: path.resolve(__dirname, "../drizzle"),
    });
  } finally {
    await pool.end();
  }
}
