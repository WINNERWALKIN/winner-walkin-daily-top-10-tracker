import { db } from "./db";
import { todos, subscriptions, streaks, type Todo, type InsertTodo, type UpdateTodoRequest } from "@shared/schema";
import { eq, and, asc, sql } from "drizzle-orm";

export interface IStorage {
  getTodos(userId: string, date: string): Promise<Todo[]>;
  createTodo(todo: InsertTodo & { userId: string }): Promise<Todo>;
  updateTodo(id: number, userId: string, updates: UpdateTodoRequest): Promise<Todo>;
  deleteTodo(id: number, userId: string): Promise<void>;
  reorderTodos(userId: string, items: { id: number; rank: number }[]): Promise<Todo[]>;
  rolloverTodos(userId: string, from: string, to: string): Promise<number>;
  getSubscription(userId: string): Promise<any>;
  updateSubscription(userId: string, status: string, stripeSubscriptionId?: string): Promise<void>;
  getStreak(userId: string): Promise<any>;
  updateStreak(userId: string, date: string, completedAll: boolean): Promise<any>;
  getDailyFocus(userId: string, date: string): Promise<string | null>;
  setDailyFocus(userId: string, date: string, content: string): Promise<void>;
  getDailyNote(userId: string, date: string): Promise<string | null>;
  setDailyNote(userId: string, date: string, content: string): Promise<void>;
  getVisionBoard(userId: string, date: string): Promise<string | null>;
  setVisionBoard(userId: string, date: string, imageUrl: string): Promise<void>;
  getAllSubscribers(): Promise<any[]>;
  deleteUser(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getTodos(userId: string, date: string): Promise<Todo[]> {
    return await db.select()
      .from(todos)
      .where(and(eq(todos.userId, userId), eq(todos.date, date)))
      .orderBy(asc(todos.rank));
  }

  async createTodo(todo: InsertTodo & { userId: string }): Promise<Todo> {
    const [newTodo] = await db.insert(todos).values(todo).returning();
    return newTodo;
  }

  async updateTodo(id: number, userId: string, updates: UpdateTodoRequest): Promise<Todo> {
    const { note, content, completed, rank } = updates;
    const [updated] = await db.update(todos)
      .set({ note, content, completed, rank })
      .where(and(eq(todos.id, id), eq(todos.userId, userId)))
      .returning();
    return updated;
  }

  async deleteTodo(id: number, userId: string): Promise<void> {
    await db.delete(todos).where(and(eq(todos.id, id), eq(todos.userId, userId)));
  }

  async deleteUser(userId: string): Promise<void> {
    const { daily_focus, notes, vision_board } = await import("@shared/schema");
    await db.delete(todos).where(eq(todos.userId, userId));
    await db.delete(daily_focus).where(eq(daily_focus.userId, userId));
    await db.delete(notes).where(eq(notes.userId, userId));
    await db.delete(vision_board).where(eq(vision_board.userId, userId));
    await db.delete(streaks).where(eq(streaks.userId, userId));
    await db.delete(subscriptions).where(eq(subscriptions.userId, userId));
    const { users } = await import("@shared/schema");
    await db.delete(users).where(eq(users.id, userId));
  }

  async reorderTodos(userId: string, items: { id: number; rank: number }[]): Promise<Todo[]> {
    const updatedTodos: Todo[] = [];
    for (const item of items) {
      const [updated] = await db.update(todos)
        .set({ rank: item.rank })
        .where(and(eq(todos.id, item.id), eq(todos.userId, userId)))
        .returning();
      if (updated) updatedTodos.push(updated);
    }
    return updatedTodos;
  }

  async rolloverTodos(userId: string, from: string, to: string): Promise<number> {
    const incomplete = await db.select()
      .from(todos)
      .where(and(eq(todos.userId, userId), eq(todos.date, from), eq(todos.completed, false)))
      .orderBy(asc(todos.rank));

    if (incomplete.length === 0) return 0;

    const existingInTo = await db.select()
      .from(todos)
      .where(and(eq(todos.userId, userId), eq(todos.date, to)));
    
    // Check if any of these already exist in the target date to avoid duplicates
    // We'll use content as a simple unique identifier for rollover
    const existingContent = new Set(existingInTo.map(t => t.content));
    const toAdd = incomplete.filter(t => !existingContent.has(t.content));

    if (toAdd.length === 0) return 0;

    // Shift existing tasks in target date down to make room at the top
    if (existingInTo.length > 0) {
      for (const item of existingInTo) {
        await db.update(todos)
          .set({ rank: item.rank + toAdd.length })
          .where(eq(todos.id, item.id));
      }
    }

    let movedCount = 0;
    for (let i = 0; i < toAdd.length; i++) {
      const todo = toAdd[i];
      await db.insert(todos).values({
        userId,
        content: todo.content,
        note: todo.note,
        date: to,
        rank: i + 1,
        completed: false
      });
      movedCount++;
    }
    return movedCount;
  }

  async listProductsWithPrices() {
    const result = await db.execute(
      sql`
        SELECT 
          p.id as product_id,
          p.name as product_name,
          pr.id as price_id,
          pr.unit_amount,
          pr.currency
        FROM stripe.products p
        JOIN stripe.prices pr ON pr.product = p.id
        WHERE p.active = true AND pr.active = true
      `
    );
    return result.rows;
  }

  async getActiveSubscribers(): Promise<{ id: string }[]> {
    return await db.select({
      id: subscriptions.userId,
    })
    .from(subscriptions)
    .where(eq(subscriptions.status, "active"));
  }

  async getAllSubscribers(): Promise<any[]> {
    const { users } = await import("@shared/schema");
    const result = await db.execute(
      sql`
        SELECT 
          u.id as user_id,
          u.email,
          u.first_name,
          u.last_name,
          u.created_at,
          u.updated_at,
          COALESCE(s.status, 'inactive') as status,
          s.stripe_subscription_id
        FROM users u
        LEFT JOIN subscriptions s ON u.id = s.user_id
        ORDER BY u.created_at DESC
      `
    );
    return result.rows;
  }

  async getSubscription(userId: string): Promise<any> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return sub;
  }

  async getUser(userId: string): Promise<any> {
    const { users } = await import("@shared/schema");
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    return user;
  }

  async updateSubscription(userId: string, status: string, stripeSubscriptionId?: string): Promise<void> {
    const existing = await this.getSubscription(userId);
    if (existing) {
      await db.update(subscriptions)
        .set({ status, stripeSubscriptionId })
        .where(eq(subscriptions.userId, userId));
    } else {
      await db.insert(subscriptions).values({ userId, status, stripeSubscriptionId });
    }
  }

  async getStreak(userId: string): Promise<any> {
    const [streak] = await db.select().from(streaks).where(eq(streaks.userId, userId));
    if (!streak) {
      const [newStreak] = await db.insert(streaks).values({ userId }).returning();
      return newStreak;
    }
    return streak;
  }

  async updateStreak(userId: string, date: string, completedAll: boolean): Promise<any> {
    const streak = await this.getStreak(userId);
    const lastDate = streak.lastCompletedDate;
    
    if (!completedAll) {
      // If they haven't completed all for today, we don't increment, but we also don't break unless it's a past day
      return streak;
    }

    if (lastDate === date) return streak; // Already updated for today

    let newCurrent = streak.currentStreak;
    const yesterday = new Date(date);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (lastDate === yesterdayStr) {
      newCurrent += 1;
    } else {
      newCurrent = 1;
    }

    const newBest = Math.max(streak.bestStreak, newCurrent);
    const newTrophies = streak.totalTrophies + 1;

    const [updated] = await db.update(streaks)
      .set({ 
        currentStreak: newCurrent, 
        bestStreak: newBest, 
        lastCompletedDate: date,
        totalTrophies: newTrophies
      })
      .where(eq(streaks.userId, userId))
      .returning();
    
    return updated;
  }

  async getDailyFocus(userId: string, date: string): Promise<string | null> {
    const { daily_focus } = await import("@shared/schema");
    const [row] = await db.select().from(daily_focus).where(and(eq(daily_focus.userId, userId), eq(daily_focus.date, date)));
    return row?.content || null;
  }

  async setDailyFocus(userId: string, date: string, content: string): Promise<void> {
    const { daily_focus } = await import("@shared/schema");
    const existing = await this.getDailyFocus(userId, date);
    if (existing !== null) {
      await db.update(daily_focus).set({ content }).where(and(eq(daily_focus.userId, userId), eq(daily_focus.date, date)));
    } else {
      await db.insert(daily_focus).values({ userId, date, content });
    }
  }

  async getDailyNote(userId: string, date: string): Promise<string | null> {
    const { notes } = await import("@shared/schema");
    const [row] = await db.select().from(notes).where(and(eq(notes.userId, userId), eq(notes.date, date)));
    return row?.content || null;
  }

  async setDailyNote(userId: string, date: string, content: string): Promise<void> {
    const { notes } = await import("@shared/schema");
    const existing = await this.getDailyNote(userId, date);
    if (existing !== null) {
      await db.update(notes).set({ content }).where(and(eq(notes.userId, userId), eq(notes.date, date)));
    } else {
      await db.insert(notes).values({ userId, date, content });
    }
  }

  async getVisionBoard(userId: string, date: string): Promise<string | null> {
    const { vision_board } = await import("@shared/schema");
    const [row] = await db.select().from(vision_board).where(and(eq(vision_board.userId, userId), eq(vision_board.date, date)));
    return row?.imageUrl || null;
  }

  async setVisionBoard(userId: string, date: string, imageUrl: string): Promise<void> {
    const { vision_board } = await import("@shared/schema");
    const existing = await this.getVisionBoard(userId, date);
    if (existing !== null) {
      await db.update(vision_board).set({ imageUrl }).where(and(eq(vision_board.userId, userId), eq(vision_board.date, date)));
    } else {
      await db.insert(vision_board).values({ userId, date, imageUrl });
    }
  }
}

export const storage = new DatabaseStorage();
