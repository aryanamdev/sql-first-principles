import ecommerce from './ecommerce.sql?raw'
import rides from './rides.sql?raw'
import saas from './saas.sql?raw'
import bank from './bank.sql?raw'
import logs from './logs.sql?raw'
import qcommerce from './qcommerce.sql?raw'
import payments from './payments.sql?raw'
import hotels from './hotels.sql?raw'

export type Dataset = { name: string; about: string; starter: string; sql: string }

// Lesson frontmatter `dataset:` picks one of these keys (default: ecommerce).
export const DATASETS: Record<string, Dataset> = {
  ecommerce: {
    name: 'ShopKart', sql: ecommerce, starter: 'SELECT * FROM customers LIMIT 10;',
    about: 'An Indian online store\'s 2024: customers, products, orders, order_items, payments, returns, plus a staff org chart (employees) and a category tree (categories).',
  },
  rides: {
    name: 'ZipRide', sql: rides, starter: 'SELECT * FROM trips LIMIT 10;',
    about: 'A ride-hailing app in Bangalore, Mumbai and Delhi, Jan–Jun 2024: riders, drivers, surge_zones, trips, ratings.',
  },
  saas: {
    name: 'Tasklane', sql: saas, starter: 'SELECT * FROM accounts LIMIT 10;',
    about: 'A project-management SaaS, 2023–2024: accounts (companies), users, subscriptions, invoices, events (product analytics).',
  },
  bank: {
    name: 'Ledgerly', sql: bank, starter: 'SELECT * FROM transactions LIMIT 10;',
    about: 'A small bank\'s ledger, Jan–Jun 2024: accounts, transactions (signed amounts: + money in, − money out), transfers.',
  },
  logs: {
    name: 'API logs', sql: logs, starter: 'SELECT * FROM requests LIMIT 10;',
    about: 'Two weeks of web API traffic, 1–14 March 2024: requests (one row per HTTP call) and errors (one row per server error).',
  },
  qcommerce: {
    name: 'Fetchly', sql: qcommerce, starter: 'SELECT * FROM orders LIMIT 10;',
    about: 'A 10-minute grocery delivery startup, Jan–Mar 2024: dark_stores, riders, customers, products, orders, order_items, deliveries, refunds. Timestamps in UTC; the business runs on India time.',
  },
  payments: {
    name: 'Paywise', sql: payments, starter: 'SELECT * FROM payments LIMIT 10;',
    about: 'A UPI payment gateway, Jan–Mar 2024: merchants, payers, banks, payments (one row per attempt), chargebacks, pricing. Timestamps in UTC; the business runs on India time.',
  },
  hotels: {
    name: 'Stayloop', sql: hotels, starter: 'SELECT * FROM bookings LIMIT 10;',
    about: 'A small Indian hotel chain, stays from Jan–Jun 2024: hotels, bookings (one room each), channels (with commission), promotions.',
  },
}
