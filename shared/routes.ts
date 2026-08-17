import { z } from "zod";
import { insertTodoSchema, todos } from "./schema";

export const api = {
  todos: {
    list: {
      method: "GET" as const,
      path: "/api/todos",
      input: z.object({
        date: z.string(), // YYYY-MM-DD
      }),
      responses: {
        200: z.array(z.custom<typeof todos.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/todos",
      input: insertTodoSchema,
      responses: {
        201: z.custom<typeof todos.$inferSelect>(),
        400: z.object({ message: z.string() }),
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/todos/:id",
      input: insertTodoSchema.partial(),
      responses: {
        200: z.custom<typeof todos.$inferSelect>(),
        404: z.object({ message: z.string() }),
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/todos/:id",
      responses: {
        204: z.void(),
        404: z.object({ message: z.string() }),
      },
    },
    reorder: {
      method: "POST" as const,
      path: "/api/todos/reorder",
      input: z.object({
        items: z.array(z.object({ id: z.number(), rank: z.number() })),
      }),
      responses: {
        200: z.array(z.custom<typeof todos.$inferSelect>()),
      },
    },
    rollover: {
      method: "POST" as const,
      path: "/api/todos/rollover",
      input: z.object({
        from: z.string(),
        to: z.string(),
      }),
      responses: {
        200: z.object({ message: z.string(), count: z.number() }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
