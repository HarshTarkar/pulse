// In-memory mock database for the fake "Pulse" store.
//
// Generated once per server process from a fixed seed, so every request (and
// every deploy) sees exactly the same 100k orders. Dates are generated as
// offsets from "today", so the dashboard always looks current.
//
// The data has a few realistic patterns so the charts are worth looking at:
//   - the business grows over the two years
//   - weekends are busier, and there's a Black Friday / holiday spike
//   - each customer's first order is on the day they joined, so the
//     "new customers" KPI is meaningful
//   - order status depends on age (recent orders are still pending/shipping)

import { Faker, en } from "@faker-js/faker";
import { DAY_MS, startOfUtcDay } from "@/lib/date-range";
import {
  CATEGORIES,
  CHANNELS,
  type Category,
  type Customer,
  type Order,
  type OrderStatus,
} from "@/lib/types";
import { buildCdf, createRng, sampleCdf, type Rng } from "./rng";

const SEED = 20_261_130;
export const ORDER_COUNT = 100_000;
const CUSTOMER_COUNT = 5_000;
const DAYS = 730;

type Product = { name: string; category: Category; price: number };

const PRODUCT_BASES: Record<Category, string[]> = {
  Electronics: [
    "Wireless Earbuds",
    "Noise-Cancelling Headphones",
    "Smartwatch",
    '27" 4K Monitor',
    "Mechanical Keyboard",
    "Portable Charger",
    "Bluetooth Speaker",
    "USB-C Hub",
    "HD Webcam",
    "Wireless Mouse",
    "Action Camera",
    "E-Reader",
  ],
  Apparel: [
    "Merino Crew Sweater",
    "Organic Cotton Tee",
    "Slim Fit Chinos",
    "Rain Shell Jacket",
    "Everyday Hoodie",
    "Leather Sneakers",
    "Wool Beanie",
    "Linen Shirt",
    "Running Shorts",
    "Denim Jacket",
  ],
  "Home & Kitchen": [
    "Pour-Over Coffee Set",
    "Cast Iron Skillet",
    "Chef's Knife",
    "Linen Duvet Cover",
    "Ceramic Dinnerware Set",
    "Air Purifier",
    "Robot Vacuum",
    "Electric Kettle",
    "Bamboo Cutting Board",
    "Scented Candle",
  ],
  Beauty: [
    "Vitamin C Serum",
    "Hydrating Face Cream",
    "SPF 50 Sunscreen",
    "Clay Face Mask",
    "Hair Repair Oil",
    "Lip Balm Trio",
    "Eau de Parfum",
    "Facial Cleanser",
  ],
  Sports: [
    "Yoga Mat",
    "Adjustable Dumbbells",
    "Trail Running Shoes",
    "Insulated Water Bottle",
    "Resistance Bands",
    "Cycling Helmet",
    "Hiking Backpack",
    "Foam Roller",
  ],
  Books: [
    "The Quiet Algorithm",
    "Design Systems Handbook",
    "A Field Guide to Birds",
    "The Long Weekend Cookbook",
    "Midnight Library Tales",
    "Atlas of Small Places",
    "Learning TypeScript",
    "The Startup Diaries",
  ],
  Toys: [
    "Wooden Building Blocks",
    "Remote Control Car",
    "Plush Bear",
    "Puzzle (1000 pcs)",
    "Science Kit",
    "Board Game: Harbor",
    "Art Supplies Set",
    "Magnetic Tiles",
  ],
};

const VARIANTS = ["", "Pro", "Lite", "Max", "Mini", "Classic", "Plus", "Air"];

const PRICE_RANGE: Record<Category, [number, number]> = {
  Electronics: [24, 899],
  Apparel: [18, 220],
  "Home & Kitchen": [12, 549],
  Beauty: [8, 95],
  Sports: [14, 320],
  Books: [9, 45],
  Toys: [12, 140],
};

const CATEGORY_WEIGHTS = [0.24, 0.2, 0.17, 0.12, 0.1, 0.1, 0.07];

const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Germany",
  "Canada",
  "India",
  "Australia",
  "France",
  "Netherlands",
  "Japan",
  "Brazil",
] as const;
const COUNTRY_WEIGHTS = [0.36, 0.12, 0.1, 0.08, 0.09, 0.06, 0.06, 0.05, 0.04, 0.04];

const EMAIL_DOMAINS = ["gmail.com", "outlook.com", "yahoo.com", "icloud.com", "proton.me"];

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function makeProducts(rng: Rng): Product[] {
  const products: Product[] = [];
  for (const category of CATEGORIES) {
    const [min, max] = PRICE_RANGE[category];
    for (const base of PRODUCT_BASES[category]) {
      // Each base product comes in 1–3 variants.
      const variantCount = rng.int(1, 3);
      const used = new Set<string>();
      for (let v = 0; v < variantCount; v++) {
        const variant = VARIANTS[rng.int(0, VARIANTS.length - 1)];
        if (used.has(variant)) continue;
        used.add(variant);
        // Log-uniform prices: lots of cheap items, a few expensive ones.
        const raw = Math.exp(Math.log(min) + rng.next() * (Math.log(max) - Math.log(min)));
        products.push({
          name: variant ? `${base} ${variant}` : base,
          category,
          price: Math.floor(raw) + 0.99,
        });
      }
    }
  }
  return products;
}

/** Relative order volume for a day, `dayIndex` 0 = oldest day. */
function dayWeight(dayIndex: number, dayStart: number, rng: Rng): number {
  const date = new Date(dayStart);
  const growth = 1 + 1.4 * (dayIndex / (DAYS - 1));
  const weekday = date.getUTCDay();
  const weekdayFactor = weekday === 0 || weekday === 6 ? 1.25 : weekday === 1 ? 0.92 : 1;

  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  let season = 1;
  if (month === 10 && day >= 24 && day <= 30)
    season = 2.6; // Black Friday week
  else if (month === 11 && day <= 22)
    season = 1.6; // holiday shopping
  else if (month === 0)
    season = 0.8; // January slump
  else if (month === 6) season = 1.15; // summer sale

  const noise = 0.85 + rng.next() * 0.3;
  return growth * weekdayFactor * season * noise;
}

function statusForAge(ageDays: number, rng: Rng): OrderStatus {
  const r = rng.next();
  if (ageDays <= 1) {
    if (r < 0.4) return "pending";
    if (r < 0.85) return "processing";
    if (r < 0.95) return "shipped";
    return "cancelled";
  }
  if (ageDays <= 5) {
    if (r < 0.15) return "processing";
    if (r < 0.75) return "shipped";
    if (r < 0.95) return "delivered";
    return "cancelled";
  }
  if (r < 0.91) return "delivered";
  if (r < 0.96) return "cancelled";
  return "refunded";
}

export type Database = {
  /** All orders, newest first. */
  orders: Order[];
  /** Lowercased "id name email product" per order, for fast search. */
  searchText: Map<Order, string>;
  customers: Customer[];
  customersById: Map<string, Customer>;
  ordersByCustomer: Map<string, Order[]>;
  generatedAt: number;
};

function generate(now: number): Database {
  const started = performance.now();
  const rng = createRng(SEED);
  const faker = new Faker({ locale: [en] });
  faker.seed(SEED);

  const today = startOfUtcDay(now);
  const firstDay = today - (DAYS - 1) * DAY_MS;
  const products = makeProducts(rng);

  // 1. Day weights => a distribution we can sample order dates from.
  const weights = Array.from({ length: DAYS }, (_, i) => dayWeight(i, firstDay + i * DAY_MS, rng));
  const orderDayCdf = buildCdf(weights);
  // Customer sign-ups follow the same shape (more marketing => more orders).
  const joinDayCdf = buildCdf(weights);

  // 2. Customers, sorted by the day they joined.
  const joinDays = Array.from({ length: CUSTOMER_COUNT }, (_, i) =>
    i === 0 ? 0 : sampleCdf(joinDayCdf, rng.next()),
  ).sort((a, b) => a - b);

  type Draft = Omit<Customer, "firstOrderAt" | "lastOrderAt" | "orderCount" | "lifetimeValue">;
  const drafts: Draft[] = joinDays.map((_, i) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const handle = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, "");
    return {
      id: `CUS-${String(i + 1).padStart(5, "0")}`,
      name: `${firstName} ${lastName}`,
      email: `${handle}${rng.int(1, 99)}@${EMAIL_DOMAINS[rng.int(0, EMAIL_DOMAINS.length - 1)]}`,
      city: faker.location.city(),
      country: rng.weighted(COUNTRIES, COUNTRY_WEIGHTS),
    };
  });

  // joinedBy[d] = how many customers had joined by day d (inclusive).
  const joinedBy = new Int32Array(DAYS);
  {
    let c = 0;
    for (let d = 0; d < DAYS; d++) {
      while (c < joinDays.length && joinDays[c] <= d) c++;
      joinedBy[d] = c;
    }
  }

  // 3. Orders: every customer's first order is on their join day; the rest
  // are spread over the period and go to customers who had already joined.
  type Raw = { day: number; customer: number };
  const raws: Raw[] = joinDays.map((day, customer) => ({ day, customer }));
  while (raws.length < ORDER_COUNT) {
    const day = sampleCdf(orderDayCdf, rng.next());
    const eligible = joinedBy[day];
    if (eligible === 0) continue;
    raws.push({ day, customer: Math.floor(rng.next() * eligible) });
  }

  const productCdf = buildCdf(
    products.map((p) => CATEGORY_WEIGHTS[CATEGORIES.indexOf(p.category)]),
  );
  const msIntoToday = now - today;

  const orders: Order[] = raws.map(({ day, customer }) => {
    const dayStart = firstDay + day * DAY_MS;
    const isToday = dayStart === today;
    const createdAt = dayStart + Math.floor(rng.next() * (isToday ? msIntoToday : DAY_MS));
    const product = products[sampleCdf(productCdf, rng.next())];
    const quantity = rng.weighted([1, 2, 3, 4], [0.7, 0.2, 0.07, 0.03]);
    const c = drafts[customer];
    return {
      id: "", // assigned after sorting so IDs increase with time
      createdAt: new Date(createdAt).toISOString(),
      customerId: c.id,
      customerName: c.name,
      customerEmail: c.email,
      product: product.name,
      category: product.category,
      quantity,
      total: round2(product.price * quantity),
      status: statusForAge(DAYS - 1 - day, rng),
      channel: rng.weighted(CHANNELS, [0.5, 0.38, 0.12]),
      country: c.country,
    };
  });

  // ISO strings sort lexicographically in time order.
  orders.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  orders.forEach((o, i) => (o.id = `ORD-${100_001 + i}`));
  orders.reverse(); // newest first: the default view needs no sorting

  // 4. Per-customer aggregates and indexes.
  const ordersByCustomer = new Map<string, Order[]>();
  const searchText = new Map<Order, string>();
  for (const o of orders) {
    let list = ordersByCustomer.get(o.customerId);
    if (!list) ordersByCustomer.set(o.customerId, (list = []));
    list.push(o);
    searchText.set(o, `${o.id} ${o.customerName} ${o.customerEmail} ${o.product}`.toLowerCase());
  }

  const customers: Customer[] = drafts.map((d) => {
    const list = ordersByCustomer.get(d.id) ?? [];
    const lifetimeValue = list.reduce(
      (sum, o) => (o.status === "cancelled" || o.status === "refunded" ? sum : sum + o.total),
      0,
    );
    return {
      ...d,
      firstOrderAt: list[list.length - 1]?.createdAt ?? "",
      lastOrderAt: list[0]?.createdAt ?? "",
      orderCount: list.length,
      lifetimeValue: round2(lifetimeValue),
    };
  });

  if (process.env.NODE_ENV !== "test") {
    console.log(
      `[pulse] generated ${orders.length.toLocaleString()} orders and ${customers.length.toLocaleString()} customers in ${Math.round(performance.now() - started)}ms`,
    );
  }

  return {
    orders,
    searchText,
    customers,
    customersById: new Map(customers.map((c) => [c.id, c])),
    ordersByCustomer,
    generatedAt: now,
  };
}

// Keep one copy per process. Stored on globalThis so dev-mode hot reloads
// don't regenerate it on every file save. Regenerated when the UTC day
// changes so "today" stays today on a long-running server.
const globalForDb = globalThis as unknown as { __pulseDb?: Database };

export function getDb(now: number = Date.now()): Database {
  const cached = globalForDb.__pulseDb;
  if (cached && startOfUtcDay(cached.generatedAt) === startOfUtcDay(now)) return cached;
  const db = generate(now);
  globalForDb.__pulseDb = db;
  return db;
}
