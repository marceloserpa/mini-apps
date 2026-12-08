"use client";

import { useState, useSyncExternalStore } from "react";

type Todo = { id: string; text: string; done: boolean };
type Filter = "all" | "active" | "completed";

const KEY = "todo-list:v1";
const EMPTY: Todo[] = [];

let cache: Todo[] | null = null;
const listeners = new Set<() => void>();

function read(): Todo[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Todo[];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Todo[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export default function TodoApp() {
  const todos = useSyncExternalStore(subscribe, read, () => EMPTY);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);

  const remaining = todos.filter((t) => !t.done).length;
  const visible = todos.filter((t) =>
    filter === "all" ? true : filter === "active" ? !t.done : t.done,
  );

  function add(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    write([...todos, { id: crypto.randomUUID(), text: value, done: false }]);
    setText("");
  }

  function toggle(id: string) {
    write(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function remove(id: string) {
    write(todos.filter((t) => t.id !== id));
  }

  function moveTo(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const from = todos.findIndex((t) => t.id === dragId);
    const to = todos.findIndex((t) => t.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...todos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    write(next);
  }

  function commitEdit(id: string) {
    const value = draft.trim();
    if (value) write(todos.map((t) => (t.id === id ? { ...t, text: value } : t)));
    else remove(id);
    setEditing(null);
  }

  return (
    <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Todo list</h1>

      <form onSubmit={add} className="mb-4 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What needs to be done?"
          aria-label="New todo"
          className="flex-1 rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Add
        </button>
      </form>

      <div className="mb-3 flex gap-1 text-sm">
        {(["all", "active", "completed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-md px-3 py-1 capitalize ${
              filter === f
                ? "bg-zinc-200 font-medium dark:bg-zinc-700"
                : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {visible.map((t) => (
          <li
            key={t.id}
            draggable={editing !== t.id}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", t.id);
              setDragId(t.id);
            }}
            onDragEnter={() => moveTo(t.id)}
            onDragOver={(e) => {
              if (dragId) e.preventDefault();
            }}
            onDrop={(e) => e.preventDefault()}
            onDragEnd={() => setDragId(null)}
            className={`group flex items-center gap-3 py-2 ${
              editing === t.id ? "" : "cursor-grab active:cursor-grabbing"
            } ${dragId === t.id ? "opacity-40" : ""}`}
          >
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => toggle(t.id)}
              aria-label={`Mark "${t.text}" as done`}
              className="size-4"
            />
            {editing === t.id ? (
              <input
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => commitEdit(t.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitEdit(t.id);
                  if (e.key === "Escape") setEditing(null);
                }}
                className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 outline-none dark:border-zinc-700"
              />
            ) : (
              <span
                onDoubleClick={() => {
                  setEditing(t.id);
                  setDraft(t.text);
                }}
                className={`flex-1 break-words ${
                  t.done ? "text-zinc-400 line-through" : ""
                }`}
              >
                {t.text}
              </span>
            )}
            <button
              onClick={() => remove(t.id)}
              aria-label={`Delete "${t.text}"`}
              className="rounded px-2 text-zinc-400 hover:text-red-500"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      {todos.length === 0 && (
        <p className="py-6 text-center text-sm text-zinc-500">
          Nothing to do. Add your first task above.
        </p>
      )}

      {todos.length > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-zinc-500">
          <span>
            {remaining} {remaining === 1 ? "item" : "items"} left
          </span>
          {todos.some((t) => t.done) && (
            <button
              onClick={() => write(todos.filter((t) => !t.done))}
              className="hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Clear completed
            </button>
          )}
        </div>
      )}
    </div>
  );
}
