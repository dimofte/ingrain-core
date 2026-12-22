import { getTableColumns } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Select aliases mapping Drizzle's camelCase keys to the snake_case column names clients expect. */
export function columns<T extends PgTable>(table: T) {
  const cols = getTableColumns(table) as Record<string, PgColumn>;
  return Object.fromEntries(Object.entries(cols).map(([k, c]) => [snake(k), c])) as Record<
    string,
    PgColumn
  >;
}
