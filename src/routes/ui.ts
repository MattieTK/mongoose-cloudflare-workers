import { Hono } from 'hono';
import { html, raw } from 'hono/html';
import { Connection } from 'mongoose';
import { getTodoModel, ITodo } from '../db/models/todo';
import { QueryLogger, QueryLog } from '../lib/query-logger';

type UiBindings = {
  connection: Connection;
  queryLogger: QueryLogger;
};

const renderPage = (todos: ITodo[], queries: QueryLog[]) => html`
  <!doctype html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Todo List - Mongoose on Cloudflare Workers</title>
      <style>
        * {
          box-sizing: border-box;
        }
        body {
          display: flex;
          font-family: system-ui, -apple-system, sans-serif;
          margin: 0;
          min-height: 100vh;
          background: #f5f5f5;
        }
        main {
          flex: 1;
          padding: 2rem;
          max-width: 600px;
        }
        h1 {
          margin: 0 0 1.5rem;
          color: #333;
        }
        aside {
          width: 400px;
          background: #1e1e1e;
          color: #d4d4d4;
          padding: 1.5rem;
          overflow-y: auto;
          font-size: 13px;
        }
        .sidebar-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.5rem;
        }
        aside h2 {
          margin: 0;
          color: #fff;
          font-size: 1rem;
        }
        aside p {
          margin: 0 0 1rem;
          color: #888;
        }
        .refresh-btn {
          background: #333;
          border: 1px solid #555;
          color: #d4d4d4;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        }
        .refresh-btn:hover {
          background: #444;
        }

        /* Form styles */
        .add-form {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }
        .add-form input {
          flex: 1;
          padding: 0.75rem;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-size: 1rem;
        }
        .add-form button {
          padding: 0.75rem 1.5rem;
          background: #0070f3;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 1rem;
          cursor: pointer;
        }
        .add-form button:hover {
          background: #0060df;
        }

        /* Todo list styles */
        .todo-list {
          background: white;
          border-radius: 8px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          overflow: hidden;
        }
        .todo-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem;
          border-bottom: 1px solid #eee;
        }
        .todo-item:last-child {
          border-bottom: none;
        }
        .todo-item.completed .todo-title {
          text-decoration: line-through;
          opacity: 0.5;
        }
        .todo-item input[type='checkbox'] {
          width: 20px;
          height: 20px;
          cursor: pointer;
        }
        .todo-title {
          flex: 1;
        }
        .delete-btn {
          background: none;
          border: none;
          color: #999;
          font-size: 1.25rem;
          cursor: pointer;
          padding: 0 0.5rem;
        }
        .delete-btn:hover {
          color: #e00;
        }
        .empty-state {
          padding: 2rem;
          text-align: center;
          color: #666;
        }

        /* Query log styles */
        #query-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .query {
          background: #2d2d2d;
          padding: 0.75rem;
          border-radius: 4px;
          border-left: 3px solid #0070f3;
          animation: fadeIn 0.3s ease;
        }
        .query.new {
          border-left-color: #f5a623;
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .query-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
        }
        .query-op {
          color: #4ec9b0;
          font-weight: 600;
        }
        .query-collection {
          color: #ce9178;
          margin-left: 0.5rem;
        }
        .query-time {
          color: #6a9955;
        }
        .query pre {
          margin: 0;
          white-space: pre-wrap;
          word-break: break-all;
          color: #9cdcfe;
          font-size: 11px;
        }
      </style>
    </head>
    <body>
      <main>
        <h1>Todo List</h1>
        <form class="add-form" id="add-form">
          <input
            type="text"
            name="title"
            placeholder="What needs to be done?"
            required
            autofocus
          />
          <button type="submit">Add</button>
        </form>

        <div class="todo-list" id="todo-list">
          ${todos.length === 0
            ? html`<div class="empty-state" id="empty-state">
                No todos yet. Add one above!
              </div>`
            : todos.map(
                (todo) => html`
                  <div
                    class="todo-item ${todo.completed ? 'completed' : ''}"
                    data-id="${todo._id}"
                  >
                    <input type="checkbox" ${todo.completed ? 'checked' : ''} />
                    <span class="todo-title">${todo.title}</span>
                    <button class="delete-btn" title="Delete">&times;</button>
                  </div>
                `
              )}
        </div>
      </main>

      <aside>
        <div class="sidebar-header">
          <h2>Database Queries</h2>
          <button class="refresh-btn" onclick="refresh()">Refresh</button>
        </div>
        <p>Queries accumulate as you interact:</p>
        <div id="query-list">
          ${queries.map(
            (q) => html`
              <div class="query">
                <div class="query-header">
                  <span>
                    <span class="query-op">${q.operation}</span>
                    <span class="query-collection">${q.collection}</span>
                  </span>
                  ${q.executionTime !== undefined
                    ? html`<span class="query-time">${q.executionTime}ms</span>`
                    : ''}
                </div>
                <pre>${JSON.stringify(q.query, null, 2)}</pre>
              </div>
            `
          )}
        </div>
      </aside>

      <script>
        // Render a single todo item
        function renderTodoItem(todo) {
          const div = document.createElement('div');
          div.className = 'todo-item' + (todo.completed ? ' completed' : '');
          div.dataset.id = todo._id;
          div.innerHTML =
            '<input type="checkbox"' +
            (todo.completed ? ' checked' : '') +
            '>' +
            '<span class="todo-title">' +
            escapeHtml(todo.title) +
            '</span>' +
            '<button class="delete-btn" title="Delete">&times;</button>';
          return div;
        }

        // Escape HTML to prevent XSS
        function escapeHtml(text) {
          const div = document.createElement('div');
          div.textContent = text;
          return div.innerHTML;
        }

        // Render queries to sidebar
        function appendQueries(queries, isNew = true) {
          const list = document.getElementById('query-list');
          queries.forEach((q) => {
            const div = document.createElement('div');
            div.className = 'query' + (isNew ? ' new' : '');
            div.innerHTML =
              '<div class="query-header">' +
              '<span>' +
              '<span class="query-op">' +
              escapeHtml(q.operation) +
              '</span>' +
              '<span class="query-collection">' +
              escapeHtml(q.collection) +
              '</span>' +
              '</span>' +
              (q.executionTime !== undefined
                ? '<span class="query-time">' + q.executionTime + 'ms</span>'
                : '') +
              '</div>' +
              '<pre>' +
              escapeHtml(JSON.stringify(q.query, null, 2)) +
              '</pre>';
            list.appendChild(div);
          });
        }

        // Refresh - fetch todos and update
        async function refresh() {
          const res = await fetch('/api/todos');
          const { data, queries } = await res.json();
          renderTodoList(data);
          appendQueries(queries);
        }

        // Render entire todo list
        function renderTodoList(todos) {
          const list = document.getElementById('todo-list');
          list.innerHTML = '';
          if (todos.length === 0) {
            list.innerHTML =
              '<div class="empty-state" id="empty-state">No todos yet. Add one above!</div>';
          } else {
            todos.forEach((todo) => list.appendChild(renderTodoItem(todo)));
          }
        }

        // Toggle todo completion
        async function toggleTodo(id, completed) {
          const res = await fetch('/api/todos/' + id, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed }),
          });
          const { data, queries } = await res.json();

          // Update the todo in the list
          const item = document.querySelector('[data-id="' + id + '"]');
          if (item && data) {
            item.className = 'todo-item' + (data.completed ? ' completed' : '');
            item.querySelector('input').checked = data.completed;
          }

          appendQueries(queries);
        }

        // Delete todo
        async function deleteTodo(id) {
          const res = await fetch('/api/todos/' + id, { method: 'DELETE' });
          const { queries } = await res.json();

          // Remove from DOM
          const item = document.querySelector('[data-id="' + id + '"]');
          if (item) {
            item.remove();
            // Check if list is empty
            const list = document.getElementById('todo-list');
            if (!list.querySelector('.todo-item')) {
              list.innerHTML =
                '<div class="empty-state" id="empty-state">No todos yet. Add one above!</div>';
            }
          }

          appendQueries(queries);
        }

        // Add todo
        async function addTodo(title) {
          const res = await fetch('/api/todos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title }),
          });
          const { data, queries } = await res.json();

          if (data && data._id) {
            const list = document.getElementById('todo-list');
            const empty = document.getElementById('empty-state');
            if (empty) empty.remove();

            // Prepend new todo
            const newItem = renderTodoItem(data);
            list.insertBefore(newItem, list.firstChild);
          }

          appendQueries(queries);
        }

        // Event delegation for todo list
        document.getElementById('todo-list').addEventListener('click', (e) => {
          const item = e.target.closest('.todo-item');
          if (!item) return;

          const id = item.dataset.id;

          if (e.target.type === 'checkbox') {
            toggleTodo(id, e.target.checked);
          } else if (e.target.classList.contains('delete-btn')) {
            deleteTodo(id);
          }
        });

        // Form submission
        document.getElementById('add-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const input = e.target.querySelector('input[name="title"]');
          const title = input.value.trim();
          if (title) {
            addTodo(title);
            input.value = '';
          }
        });
      </script>
    </body>
  </html>
`;

export const createUiRoutes = () => {
  const ui = new Hono<{ Variables: UiBindings }>();

  ui.get('/', async (c) => {
    const connection = c.get('connection');
    const queryLogger = c.get('queryLogger');
    const Todo = getTodoModel(connection);

    const startTime = Date.now();
    const todos = await Todo.find().sort({ createdAt: -1 }).lean();
    queryLogger.log('find', 'todos', { sort: { createdAt: -1 } }, Date.now() - startTime);

    return c.html(renderPage(todos as ITodo[], queryLogger.getQueries()));
  });

  return ui;
};
