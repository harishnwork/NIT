import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const databaseDirectory = path.dirname(path.resolve(env.databasePath));
fs.mkdirSync(databaseDirectory, { recursive: true });

export const db = new Database(env.databasePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL CHECK (role IN ('Student', 'Staff Faculty', 'Admin')),
    user_id TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    profile_pic TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at);
`);

const columnNames = db.prepare("PRAGMA table_info(users)").all();
const existingColumns = new Set(columnNames.map((column) => column.name));
for (const column of ["email", "phone", "address", "profile_pic"]) {
  if (!existingColumns.has(column)) {
    db.prepare(`ALTER TABLE users ADD COLUMN ${column} TEXT`).run();
  }
}

const seedUsers = [
  {
    role: "Student",
    user_id: "NIT2025001",
    password: "master@2025",
    full_name: "Aisha Nair",
    email: "aisha.nair@nit.edu",
    phone: "9887654321",
    address: "Block A, Hostel 3",
    profile_pic:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
  },
  {
    role: "Staff Faculty",
    user_id: "NITFAC001",
    password: "faculty@2025",
    full_name: "Dr. Neha Sharma",
    email: "neha.sharma@nit.edu",
    phone: "9988776655",
    address: "Department of Computer Science",
    profile_pic:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
  },
  {
    role: "Admin",
    user_id: "NITADMIN",
    password: "admin@2025",
    full_name: "Admin Team",
    email: "admin@nit.edu",
    phone: "9090909090",
    address: "Main Administration Block",
    profile_pic:
      "https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=400&q=80",
  },
];

for (const user of seedUsers) {
  db.prepare(
    `
    INSERT OR IGNORE INTO users (role, user_id, password, full_name, email, phone, address, profile_pic)
    VALUES (@role, @user_id, @password, @full_name, @email, @phone, @address, @profile_pic)
  `,
  ).run(user);
}

logger.info(
  { databasePath: path.resolve(env.databasePath) },
  "Database initialized",
);

export const closeDatabase = () => {
  if (db.open) {
    db.close();
    logger.info("Database connection closed");
  }
};
