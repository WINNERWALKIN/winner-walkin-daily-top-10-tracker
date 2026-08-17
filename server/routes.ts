import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { getUncachableStripeClient } from "./stripeClient";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get("/api/products", async (req, res) => {
    try {
      // In a real app with many products, we might filter here
      // But for Winner Walkin, we just have the one $4.99/month plan
      const products = await storage.listProductsWithPrices();
      res.json(products);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.post("/api/checkout", async (req: any, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const { priceId } = req.body;
      const stripe = await getUncachableStripeClient();

      let customerId: string;
      const user = await storage.getUser(userId); // from auth storage
      const appUser = await storage.getSubscription(userId); // our metadata

      if (appUser?.stripeCustomerId) {
        customerId = appUser.stripeCustomerId;
      } else {
        const customer = await stripe.customers.create({
          email: user?.email || undefined,
          metadata: { userId },
        });
        customerId = customer.id;
        // In reality, storage.updateSubscription should handle customerId too
        // But for this simplified flow, we'll just use it in session
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [{ price: priceId, quantity: 1 }],
        mode: 'subscription',
        success_url: `${req.protocol}://${req.get('host')}/?success=true`,
        cancel_url: `${req.protocol}://${req.get('host')}/?canceled=true`,
      });

      res.json({ url: session.url });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Checkout failed" });
    }
  });
  
  app.get(api.todos.list.path, async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const date = req.query.date as string;
      if (!date) {
        return res.status(400).json({ message: "Date is required" });
      }

      const sub = await storage.getSubscription(userId);
      if (!sub || sub.status !== "active") {
        return res.status(403).json({ message: "Subscription required", subscriptionStatus: sub?.status || "inactive" });
      }

      const todos = await storage.getTodos(userId, date);
      res.json(todos);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch todos" });
    }
  });

  app.post(api.todos.create.path, async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const input = api.todos.create.input.parse(req.body);
      const existing = await storage.getTodos(userId, input.date);
      if (existing.length >= 10) {
        return res.status(400).json({ message: "Daily limit of 10 tasks reached!" });
      }
      
      const todo = await storage.createTodo({ ...input, userId });
      res.status(201).json(todo);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create todo" });
    }
  });

  app.get("/api/streaks", async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });
      const streak = await storage.getStreak(userId);
      res.json(streak);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch streak" });
    }
  });

  app.get("/api/focus", async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });
      const date = req.query.date as string;
      const focus = await storage.getDailyFocus(userId, date);
      res.json({ content: focus });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch focus" });
    }
  });

  app.post("/api/focus", async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });
      const { date, content } = req.body;
      await storage.setDailyFocus(userId, date, content);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to set focus" });
    }
  });

  app.get("/api/notes", async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });
      const date = req.query.date as string;
      const note = await storage.getDailyNote(userId, date);
      res.json({ content: note });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch notes" });
    }
  });

  app.post("/api/notes", async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });
      const { date, content } = req.body;
      await storage.setDailyNote(userId, date, content);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to set notes" });
    }
  });

  app.get("/api/vision-board", async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });
      const date = req.query.date as string;
      const imageUrl = await storage.getVisionBoard(userId, date);
      res.json({ imageUrl });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch vision board" });
    }
  });

  app.post("/api/vision-board", async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });
      const { date, imageUrl } = req.body;
      await storage.setVisionBoard(userId, date, imageUrl);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to set vision board" });
    }
  });

  app.patch(api.todos.update.path, async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const id = parseInt(req.params.id as string);
      const input = api.todos.update.input.parse(req.body);
      const updated = await storage.updateTodo(id, userId, input);
      if (!updated) {
        return res.status(404).json({ message: "Todo not found" });
      }

      if (input.completed) {
        const dateTodos = await storage.getTodos(userId, updated.date);
        const allCompleted = dateTodos.length === 10 && dateTodos.every(t => t.completed);
        if (allCompleted) {
          await storage.updateStreak(userId, updated.date, true);
        }
      }

      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Failed to update todo" });
    }
  });

  app.delete(api.todos.delete.path, async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const id = parseInt(req.params.id as string);
      await storage.deleteTodo(id, userId);
      res.status(204).end();
    } catch (err) {
      res.status(500).json({ message: "Failed to delete todo" });
    }
  });

  app.post(api.todos.reorder.path, async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const input = api.todos.reorder.input.parse(req.body);
      const updated = await storage.reorderTodos(userId, input.items);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Failed to reorder todos" });
    }
  });

  app.post(api.todos.rollover.path, async (req, res) => {
    try {
      const userId = req.header("x-replit-user-id");
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const input = api.todos.rollover.input.parse(req.body);
      const count = await storage.rolloverTodos(userId, input.from, input.to);
      res.json({ message: "Rollover successful", count });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Failed to rollover todos" });
    }
  });

  // Admin route: list all subscribers
  app.get("/api/admin/subscribers", async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user?.claims?.sub;
      if (!userId) return res.status(401).json({ message: "Unauthorized" });

      const dbUser = await storage.getUser(userId);
      if (!dbUser || dbUser.email !== "brink@Winnerwalkin.com") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const subscribers = await storage.getAllSubscribers();
      res.json(subscribers);
    } catch (err) {
      console.error("Admin subscribers error:", err);
      res.status(500).json({ message: "Failed to fetch subscribers" });
    }
  });

  // Admin route: delete a user
  app.delete("/api/admin/users/:userId", async (req, res) => {
    try {
      const user = req.user as any;
      const adminUserId = user?.claims?.sub;
      if (!adminUserId) return res.status(401).json({ message: "Unauthorized" });

      const dbUser = await storage.getUser(adminUserId);
      if (!dbUser || dbUser.email !== "brink@Winnerwalkin.com") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const targetUserId = req.params.userId;
      if (targetUserId === adminUserId) {
        return res.status(400).json({ message: "Cannot delete yourself" });
      }

      await storage.deleteUser(targetUserId);
      res.json({ success: true, message: "User deleted" });
    } catch (err) {
      console.error("Admin delete user error:", err);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  return httpServer;
}
