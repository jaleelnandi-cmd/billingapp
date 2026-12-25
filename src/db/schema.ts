import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
  index,
} from "drizzle-orm/pg-core";
import type { LetterheadConfig } from "@/lib/types";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    mobile: varchar("mobile", { length: 15 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    displayName: varchar("display_name", { length: 120 }).notNull().default(""),
    enabled: boolean("enabled").notNull().default(true),
    letterheadConfig: jsonb("letterhead_config").$type<LetterheadConfig>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_mobile_uq").on(t.mobile)],
);

export const bills = pgTable(
  "bills",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    billNumber: integer("bill_number").notNull(),
    customerName: varchar("customer_name", { length: 200 }).notNull().default(""),
    billDate: varchar("bill_date", { length: 20 }).notNull(),
    status: varchar("status", { length: 10 }).notNull().default("draft"), // draft | final
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("bills_user_number_uq").on(t.userId, t.billNumber),
    index("bills_user_idx").on(t.userId),
  ],
);

export const billItems = pgTable(
  "bill_items",
  {
    id: serial("id").primaryKey(),
    billId: integer("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    slNo: integer("sl_no").notNull(),
    itemName: varchar("item_name", { length: 300 }).notNull(),
    quantity: numeric("quantity", { precision: 14, scale: 3 }).notNull(),
    rate: numeric("rate", { precision: 14, scale: 2 }).notNull(),
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
  },
  (t) => [index("bill_items_bill_idx").on(t.billId)],
);

// Single-row table (id = 1) holding the editable Admin ID + password hash.
export const adminAccount = pgTable("admin_account", {
  id: integer("id").primaryKey(),
  adminId: varchar("admin_id", { length: 60 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 120 }).notNull().default(""),
  setupCompleted: boolean("setup_completed").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
