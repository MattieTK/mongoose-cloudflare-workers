import { Hono } from 'hono';
import { Connection } from 'mongoose';
import { getTodoModel } from '../db/models/todo';
import { QueryLogger } from '../lib/query-logger';

type ApiBindings = {
  connection: Connection;
  queryLogger: QueryLogger;
};

export const createApiRoutes = () => {
  const api = new Hono<{ Variables: ApiBindings }>();

  api.get('/todos', async (c) => {
    const connection = c.get('connection');
    const queryLogger = c.get('queryLogger');
    const Todo = getTodoModel(connection);

    const startTime = Date.now();
    const todos = await Todo.find().sort({ createdAt: -1 }).lean();
    queryLogger.log('find', 'todos', { sort: { createdAt: -1 } }, Date.now() - startTime);

    return c.json({ data: todos, queries: queryLogger.getQueries() });
  });

  api.post('/todos', async (c) => {
    const connection = c.get('connection');
    const queryLogger = c.get('queryLogger');
    const Todo = getTodoModel(connection);

    const body = await c.req.json<{ title: string }>();

    if (!body.title?.trim()) {
      return c.json({ error: 'Title is required', queries: queryLogger.getQueries() }, 400);
    }

    const startTime = Date.now();
    const todo = await Todo.create({ title: body.title.trim() });
    queryLogger.log('insertOne', 'todos', { title: body.title.trim() }, Date.now() - startTime);

    return c.json({ data: todo, queries: queryLogger.getQueries() }, 201);
  });

  api.patch('/todos/:id', async (c) => {
    const connection = c.get('connection');
    const queryLogger = c.get('queryLogger');
    const Todo = getTodoModel(connection);

    const { id } = c.req.param();
    const body = await c.req.json<{ title?: string; completed?: boolean }>();

    const startTime = Date.now();
    const todo = await Todo.findByIdAndUpdate(id, body, { new: true }).lean();
    queryLogger.log('findOneAndUpdate', 'todos', { _id: id, $set: body }, Date.now() - startTime);

    if (!todo) {
      return c.json({ error: 'Todo not found', queries: queryLogger.getQueries() }, 404);
    }

    return c.json({ data: todo, queries: queryLogger.getQueries() });
  });

  api.delete('/todos/:id', async (c) => {
    const connection = c.get('connection');
    const queryLogger = c.get('queryLogger');
    const Todo = getTodoModel(connection);

    const { id } = c.req.param();

    const startTime = Date.now();
    const result = await Todo.findByIdAndDelete(id);
    queryLogger.log('findOneAndDelete', 'todos', { _id: id }, Date.now() - startTime);

    if (!result) {
      return c.json({ error: 'Todo not found', queries: queryLogger.getQueries() }, 404);
    }

    return c.json({ data: { success: true }, queries: queryLogger.getQueries() });
  });

  return api;
};
