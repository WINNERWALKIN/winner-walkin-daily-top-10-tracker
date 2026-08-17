import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import type { CreateTodoRequest, UpdateTodoRequest, ReorderTodosRequest, RolloverRequest } from "@shared/schema";

export function useTodos(date: string) {
  return useQuery({
    queryKey: [api.todos.list.path, date],
    queryFn: async () => {
      // Use URLSearchParams for GET request input
      const params = new URLSearchParams({ date });
      const url = `${api.todos.list.path}?${params.toString()}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch todos");
      return api.todos.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateTodoRequest) => {
      const res = await fetch(api.todos.create.path, {
        method: api.todos.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create todo");
      return api.todos.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.todos.list.path, variables.date] });
    },
  });
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & UpdateTodoRequest) => {
      const url = buildUrl(api.todos.update.path, { id });
      const res = await fetch(url, {
        method: api.todos.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update todo");
      return api.todos.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      // Invalidate queries for the specific date of the updated todo
      queryClient.invalidateQueries({ queryKey: [api.todos.list.path, data.date] });
    },
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const url = buildUrl(api.todos.delete.path, { id });
      const res = await fetch(url, {
        method: api.todos.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete todo");
    },
    onSuccess: () => {
      // Invalidate all todo lists since we don't know the date easily here without passing it
      queryClient.invalidateQueries({ queryKey: [api.todos.list.path] });
    },
  });
}

export function useReorderTodos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ReorderTodosRequest) => {
      const res = await fetch(api.todos.reorder.path, {
        method: api.todos.reorder.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to reorder todos");
      return api.todos.reorder.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      if (data.length > 0) {
        queryClient.invalidateQueries({ queryKey: [api.todos.list.path, data[0].date] });
      }
    },
  });
}

export function useRolloverTodos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: RolloverRequest) => {
      const res = await fetch(api.todos.rollover.path, {
        method: api.todos.rollover.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to rollover todos");
      return api.todos.rollover.responses[200].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.todos.list.path, variables.to] });
    },
  });
}
