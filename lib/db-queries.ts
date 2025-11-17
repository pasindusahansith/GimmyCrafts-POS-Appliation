import { getDatabase, schema } from "@/db/index";
import { and, between, count, desc, eq, gte, sql, sum } from "drizzle-orm";

const { products, stockRecords, sales, saleItems } = schema;

// Get current month start timestamp
function getCurrentMonthStart(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return Math.floor(start.getTime() / 1000);
}

function getLastMonthStart(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return Math.floor(start.getTime() / 1000);
}

function getPreviousMonthStart(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  return Math.floor(start.getTime() / 1000);
}

// Get this month's profit
export async function getThisMonthProfit(): Promise<number> {
  const db = await getDatabase();
  const monthStart = getCurrentMonthStart();

  // Get all sales this month with their items
  const monthSales = await db
    .select({
      saleId: saleItems.saleId,
      productId: saleItems.productId,
      qty: saleItems.qty,
      price: saleItems.price,
      createdAt: sales.createdAt,
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .where(gte(sales.createdAt, monthStart));

  let totalProfit = 0;

  for (const sale of monthSales) {
    // Get the cost from the most recent stock record before the sale (FIFO approach)
    const stockRecord = await db
      .select()
      .from(stockRecords)
      .where(
        and(
          eq(stockRecords.productId, sale.productId),
          sql`${stockRecords.createdAt} <= ${sale.createdAt}`
        )
      )
      .orderBy(desc(stockRecords.createdAt))
      .limit(1);

    const cost = stockRecord[0]?.cost || 0;
    const revenue = sale.qty * sale.price;
    const profit = revenue - sale.qty * cost;
    totalProfit += profit;
  }

  return totalProfit;
}

export async function getLastMonthProfit(): Promise<number> {
  const db = await getDatabase();
  const lastMonthStart = getLastMonthStart();
  const thisMonthStart = getCurrentMonthStart()
  const result = await db
    .select({
      total: sum(sql<number>`${stockRecords.cost} * ${stockRecords.qty}`),
    })
    .from(stockRecords)
    .where(between(stockRecords.createdAt, lastMonthStart, thisMonthStart));
  return Number(result[0]?.total || 0);
}
export async function getPreviousMonthProfit(): Promise<number> {
  const db = await getDatabase();
  const previousMonthStart = getPreviousMonthStart();
  const lastMonthStart = getLastMonthStart()
  const result = await db
    .select({
      total: sum(sql<number>`${stockRecords.cost} * ${stockRecords.qty}`),
    })
    .from(stockRecords)
    .where(between(stockRecords.createdAt, previousMonthStart, lastMonthStart));
  return Number(result[0]?.total || 0);
}

export async function getThisMonthExpenses(): Promise<number> {
  const db = await getDatabase();
  const monthStart = getCurrentMonthStart();
  const result = await db
    .select({
      total: sum(sql<number>`${stockRecords.cost} * ${stockRecords.qty}`),
    })
    .from(stockRecords)
    .where(gte(stockRecords.createdAt, monthStart));
  return Number(result[0]?.total || 0);
}
export async function getLastMonthExpenses(): Promise<number> {
  const db = await getDatabase();
  const lastMonthStart = getLastMonthStart();
  const thismonthStart = getCurrentMonthStart()
  const result = await db
    .select({
      total: sum(sql<number>`${stockRecords.cost} * ${stockRecords.qty}`),
    })
    .from(stockRecords)
    .where(between(stockRecords.createdAt, lastMonthStart, thismonthStart));
  return Number(result[0]?.total || 0);
}
export async function getPreviousMonthExpenses(): Promise<number> {
  const db = await getDatabase();
  const previousMonthStart = getPreviousMonthStart();
  const lastMonthStart = getLastMonthStart();
  const result = await db
    .select({
      total: sum(sql<number>`${stockRecords.cost} * ${stockRecords.qty}`),
    })
    .from(stockRecords)
    .where(between(stockRecords.createdAt, previousMonthStart, lastMonthStart));
  return Number(result[0]?.total || 0);
}

export async function getThisMonthRevenue(): Promise<number> {
  const db = await getDatabase();
  const monthStart = getCurrentMonthStart();

  // Get all sales this month with their items
  const monthSales = await db
    .select({
      saleId: saleItems.saleId,
      productId: saleItems.productId,
      qty: saleItems.qty,
      price: saleItems.price,
      createdAt: sales.createdAt,
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .where(gte(sales.createdAt, monthStart));

  let totalRevenue = 0;

  for (const sale of monthSales) {
    totalRevenue += Number(sale.price) * Number(sale.qty);
  }
  return totalRevenue;
}

// Get this month's sale count
export async function getThisMonthSaleCount(): Promise<number> {
  const db = await getDatabase();
  const monthStart = getCurrentMonthStart();

  const result = await db
    .select({ count: count() })
    .from(sales)
    .where(gte(sales.createdAt, monthStart));

  return result[0]?.count || 0;
}

// Get total stock quantity
export async function getTotalStockQty(): Promise<number> {
  const db = await getDatabase();
  const result = await db
    .select({
      total: sql<number>`COALESCE(SUM(${products.stockCount}), 0)`,
    })
    .from(products);

  return result[0]?.total || 0;
}

// Get most sold item this month
export async function getMostSoldItemThisMonth(): Promise<{
  productId: number;
  colorCode: string;
  color: string | null;
  thickness: string;
  totalQty: number;
} | null> {
  const db = await getDatabase();
  const monthStart = getCurrentMonthStart();

  const result = await db
    .select({
      productId: saleItems.productId,
      colorCode: products.colorCode,
      color: products.color,
      thickness: products.thickness,
      totalQty: sql<number>`SUM(${saleItems.qty})`,
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .innerJoin(products, eq(saleItems.productId, products.id))
    .where(gte(sales.createdAt, monthStart))
    .groupBy(
      saleItems.productId,
      products.colorCode,
      products.color,
      products.thickness
    )
    .orderBy(desc(sql<number>`SUM(${saleItems.qty})`))
    .limit(1);

  return result[0] || null;
}

// Get all products
export async function getAllProducts() {
  const db = await getDatabase();
  return await db.select().from(products).orderBy(desc(products.createdAt));
}

// Get low stock products (stock < 10)
export async function getLowStockProducts() {
  const db = await getDatabase();
  return await db
    .select()
    .from(products)
    .where(sql`${products.stockCount} < 10`)
    .orderBy(products.stockCount);
}

// Get product by ID
export async function getProductById(id: number) {
  const db = await getDatabase();
  const result = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  return result[0] || null;
}

// Get stock records for a product
export async function getStockRecordsByProductId(productId: number) {
  const db = await getDatabase();
  return await db
    .select()
    .from(stockRecords)
    .where(eq(stockRecords.productId, productId))
    .orderBy(desc(stockRecords.createdAt));
}

// Get latest stock record price for a product
export async function getLatestStockRecordPrice(
  productId: number
): Promise<number | null> {
  const db = await getDatabase();
  const result = await db
    .select({ price: stockRecords.price })
    .from(stockRecords)
    .where(eq(stockRecords.productId, productId))
    .orderBy(desc(stockRecords.createdAt))
    .limit(1);

  return result[0]?.price || null;
}

// Get sales for a product
export async function getSalesByProductId(productId: number) {
  const db = await getDatabase();
  return await db
    .select({
      sale: sales,
      saleItem: saleItems,
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .where(eq(saleItems.productId, productId))
    .orderBy(desc(sales.createdAt));
}

// Get all sales
export async function getAllSales() {
  const db = await getDatabase();
  return await db.select().from(sales).orderBy(desc(sales.createdAt));
}

// Get sale items for a sale
export async function getSaleItemsBySaleId(saleId: number) {
  const db = await getDatabase();
  return await db
    .select({
      saleItem: saleItems,
      product: products,
    })
    .from(saleItems)
    .innerJoin(products, eq(saleItems.productId, products.id))
    .where(eq(saleItems.saleId, saleId));
}

// Create a new product
export async function createProduct(data: {
  colorCode: string;
  color?: string;
  weight?: number;
  thickness: string;
  stockCount?: number;
}) {
  const db = await getDatabase();
  const now = Math.floor(Date.now() / 1000);
  const result = await db
    .insert(products)
    .values({
      ...data,
      stockCount: data.stockCount || 0,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return result[0];
}

// Create a new stock record
export async function createStockRecord(data: {
  productId: number;
  batch: string;
  cost: number;
  qty: number;
  price: number;
}) {
  const db = await getDatabase();
  const now = Math.floor(Date.now() / 1000);
  const result = await db
    .insert(stockRecords)
    .values({
      ...data,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  // Update product stock count
  const product = await db
    .select()
    .from(products)
    .where(eq(products.id, data.productId))
    .limit(1);

  if (product[0]) {
    await db
      .update(products)
      .set({
        stockCount: (product[0].stockCount || 0) + data.qty,
        updatedAt: now,
      })
      .where(eq(products.id, data.productId));
  }

  return result[0];
}

// Create a new sale
export async function createSale() {
  const db = await getDatabase();
  const now = Math.floor(Date.now() / 1000);
  const result = await db
    .insert(sales)
    .values({
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return result[0];
}

// Create sale items
export async function createSaleItems(
  saleId: number,
  items: Array<{ productId: number; qty: number; price: number }>
) {
  const db = await getDatabase();
  const now = Math.floor(Date.now() / 1000);

  // Insert all sale items
  const saleItemsData = items.map((item) => ({
    saleId,
    productId: item.productId,
    qty: item.qty,
    price: item.price,
    createdAt: now,
    updatedAt: now,
  }));

  const result = await db.insert(saleItems).values(saleItemsData).returning();

  // Update product stock counts
  for (const item of items) {
    const product = await db
      .select()
      .from(products)
      .where(eq(products.id, item.productId))
      .limit(1);

    if (product[0] && (product[0].stockCount || 0) >= item.qty) {
      await db
        .update(products)
        .set({
          stockCount: (product[0].stockCount || 0) - item.qty,
          updatedAt: now,
        })
        .where(eq(products.id, item.productId));
    }
  }

  return result;
}
