import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const rooms=sqliteTable('rooms',{
 code:text('code').primaryKey(),
 createHash:text('create_hash').notNull().unique(),
 payload:text('payload').notNull(),
 revision:integer('revision').notNull().default(1),
 expires:integer('expires').notNull()
});
export const limits=sqliteTable('request_limits',{
 key:text('key').primaryKey(),count:integer('count').notNull(),expires:integer('expires').notNull()
});
