import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const products = sqliteTable('products', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  colorCode: text('colorCode').notNull().unique(),
  color: text('color'),
  weight: real('weight').default(50),
  thickness: text('thickness').notNull(),
  stockCount: integer('stockCount').notNull().default(0),
  createdAt: integer('createdAt')
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt')
    .notNull()
    .default(sql`(unixepoch())`),
});

export const stockRecords = sqliteTable('stockRecords', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  productId: integer('productId')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  batch: text('batch').notNull(),
  cost: real('cost').notNull(),
  qty: integer('qty').notNull(),
  price: real('price').notNull(),
  createdAt: integer('createdAt')
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt')
    .notNull()
    .default(sql`(unixepoch())`),
});

export const sales = sqliteTable('sales', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  createdAt: integer('createdAt')
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt')
    .notNull()
    .default(sql`(unixepoch())`),
});

export const saleItems = sqliteTable('saleItems', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  saleId: integer('saleId')
    .notNull()
    .references(() => sales.id, { onDelete: 'cascade' }),
  productId: integer('productId')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  qty: integer('qty').notNull(),
  price: real('price').notNull(),
  createdAt: integer('createdAt')
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updatedAt')
    .notNull()
    .default(sql`(unixepoch())`),
});

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type StockRecord = typeof stockRecords.$inferSelect;
export type NewStockRecord = typeof stockRecords.$inferInsert;
export type Sale = typeof sales.$inferSelect;
export type NewSale = typeof sales.$inferInsert;
export type SaleItem = typeof saleItems.$inferSelect;
export type NewSaleItem = typeof saleItems.$inferInsert;

