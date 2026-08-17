import { pgTable, text, serial, integer, boolean, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const todos = pgTable("todos", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  content: text("content").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  rank: integer("rank").notNull(), // 1-10
  completed: boolean("completed").notNull().default(false),
  note: text("note"),
});

export const daily_focus = pgTable("daily_focus", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  content: text("content").notNull(),
});

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  content: text("content").notNull(),
});

export const streaks = pgTable("streaks", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  currentStreak: integer("current_streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  lastCompletedDate: text("last_completed_date"), // YYYY-MM-DD
  totalTrophies: integer("total_trophies").notNull().default(0),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  status: text("status").notNull().default("inactive"), // active, inactive, trialing
});

export const vision_board = pgTable("vision_board", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  imageUrl: text("image_url").notNull(),
});

export const insertTodoSchema = createInsertSchema(todos).omit({ id: true });

export type Todo = typeof todos.$inferSelect;
export type InsertTodo = z.infer<typeof insertTodoSchema>;

// API Types
export type CreateTodoRequest = InsertTodo;
export type UpdateTodoRequest = Partial<InsertTodo>;

export type ReorderTodosRequest = {
  items: { id: number; rank: number }[];
};

export type RolloverRequest = {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
};
