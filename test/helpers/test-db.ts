import type { DBType } from "@/types/db-type";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

config({ path: ".env.test", quiet: true });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set in .env.test");
}

const testPool = new Pool({ connectionString, max: 5 });

export const testDB: DBType = drizzle({ client: testPool });

/** 테스트 파일의 `afterAll`에서 호출해 커넥션 풀을 정리합니다. */
export const closeTestDB = () => testPool.end();
