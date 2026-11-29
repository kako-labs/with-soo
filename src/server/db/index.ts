import { join } from "node:path";
import * as schema from "./schema";
import { openDatabase, type Db } from "./sqlite";

export { openDatabase, schema };
export type { Db };

// 개발 중 파일이 다시 읽혀도 연결을 하나만 쓰게 전역에 둔다.
const g = globalThis as typeof globalThis & { __withSooDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  g.__withSooDb ??= Promise.resolve()
    .then(() => openDatabase(process.env.SQLITE_PATH || join(".data", "with-soo.sqlite"), {
      seedDemo: process.env.DEMO_MODE !== "false",
    }))
    .catch((error: unknown) => {
      g.__withSooDb = undefined;
      throw error;
    });
  return g.__withSooDb;
}
