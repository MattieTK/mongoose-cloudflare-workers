import { describe, it, expect, beforeAll } from 'vitest';
import { env, SELF } from 'cloudflare:test';

interface TestEnv {
  MONGODB_URI: string;
}

describe('MongoDB Connection Tests', () => {
  beforeAll(() => {
    // Ensure MONGODB_URI is configured
    const testEnv = env as TestEnv;
    if (!testEnv.MONGODB_URI) {
      console.warn('MONGODB_URI not set - tests will fail');
    }
  });

  describe('UI Routes', () => {
    it('returns the todo list page', async () => {
      const response = await SELF.fetch('http://localhost/');
      expect(response.status).toBe(200);

      const text = await response.text();
      expect(text).toContain('Todo List');
      expect(text).toContain('Database Queries');
    });
  });

  describe('API Routes', () => {
    it('lists todos via GET /api/todos', async () => {
      const response = await SELF.fetch('http://localhost/api/todos');
      expect(response.status).toBe(200);

      const todos = await response.json();
      expect(Array.isArray(todos)).toBe(true);
    });

    it('creates a todo via POST /api/todos', async () => {
      const response = await SELF.fetch('http://localhost/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Test todo from vitest' }),
      });

      expect(response.status).toBe(201);

      const todo = (await response.json()) as { title: string; completed: boolean; _id: string };
      expect(todo.title).toBe('Test todo from vitest');
      expect(todo.completed).toBe(false);
      expect(todo._id).toBeDefined();
    });

    it('returns 400 for empty title', async () => {
      const response = await SELF.fetch('http://localhost/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '' }),
      });

      expect(response.status).toBe(400);
    });

    it('toggles a todo via PATCH /api/todos/:id', async () => {
      // First create a todo
      const createResponse = await SELF.fetch('http://localhost/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Toggle test' }),
      });
      const created = (await createResponse.json()) as { _id: string };

      // Then toggle it
      const patchResponse = await SELF.fetch(`http://localhost/api/todos/${created._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: true }),
      });

      expect(patchResponse.status).toBe(200);

      const updated = (await patchResponse.json()) as { completed: boolean };
      expect(updated.completed).toBe(true);
    });

    it('deletes a todo via DELETE /api/todos/:id', async () => {
      // First create a todo
      const createResponse = await SELF.fetch('http://localhost/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Delete test' }),
      });
      const created = (await createResponse.json()) as { _id: string };

      // Then delete it
      const deleteResponse = await SELF.fetch(`http://localhost/api/todos/${created._id}`, {
        method: 'DELETE',
      });

      expect(deleteResponse.status).toBe(200);

      const result = (await deleteResponse.json()) as { success: boolean };
      expect(result.success).toBe(true);
    });

    it('returns 404 for non-existent todo', async () => {
      const response = await SELF.fetch('http://localhost/api/todos/000000000000000000000000', {
        method: 'DELETE',
      });

      expect(response.status).toBe(404);
    });
  });
});
