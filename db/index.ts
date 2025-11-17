import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

let db: ReturnType<typeof drizzle> | null = null;
let sqliteDb: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<void> | null = null;

async function initializeDatabase() {
  if (sqliteDb) {
    return; // Already initialized
  }
  
  const sqlite = await SQLite.openDatabaseAsync('gimmy.db');
  sqliteDb = sqlite;
  
  // Enable foreign keys
  await sqlite.execAsync('PRAGMA foreign_keys = ON;');
  
  // Create Products table
  await sqlite.execAsync(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      colorCode TEXT NOT NULL UNIQUE,
      color TEXT,
      weight REAL DEFAULT 50,
      thickness TEXT NOT NULL,
      stockCount INTEGER NOT NULL DEFAULT 0,
      createdAt INTEGER NOT NULL DEFAULT (unixepoch()),
      updatedAt INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);

  // Create StockRecords table
  await sqlite.execAsync(`
    CREATE TABLE IF NOT EXISTS stockRecords (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      productId INTEGER NOT NULL,
      batch TEXT NOT NULL,
      cost REAL NOT NULL,
      qty INTEGER NOT NULL,
      price REAL NOT NULL,
      createdAt INTEGER NOT NULL DEFAULT (unixepoch()),
      updatedAt INTEGER NOT NULL DEFAULT (unixepoch()),
      FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE
    );
  `);

  // Create Sales table
  await sqlite.execAsync(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      createdAt INTEGER NOT NULL DEFAULT (unixepoch()),
      updatedAt INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);

  // Create SaleItems table
  await sqlite.execAsync(`
    CREATE TABLE IF NOT EXISTS saleItems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      saleId INTEGER NOT NULL,
      productId INTEGER NOT NULL,
      qty INTEGER NOT NULL,
      price REAL NOT NULL,
      createdAt INTEGER NOT NULL DEFAULT (unixepoch()),
      updatedAt INTEGER NOT NULL DEFAULT (unixepoch()),
      FOREIGN KEY (saleId) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE
    );
  `);

  // Create indexes for better performance
  await sqlite.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_stockRecords_productId ON stockRecords(productId);
    CREATE INDEX IF NOT EXISTS idx_saleItems_saleId ON saleItems(saleId);
    CREATE INDEX IF NOT EXISTS idx_saleItems_productId ON saleItems(productId);
    CREATE INDEX IF NOT EXISTS idx_sales_createdAt ON sales(createdAt);
  `);

  console.log('Database initialized successfully');
}

export async function getDatabase() {
  if (!db) {
    if (!initPromise) {
      initPromise = initializeDatabase();
    }
    await initPromise;
    
    if (!sqliteDb) {
      throw new Error('Database initialization failed');
    }
    
    if (!db) {
      db = drizzle(sqliteDb, { schema });
    }
  }
  return db;
}

export function getSQLiteDatabase() {
  return sqliteDb;
}

export { schema };

