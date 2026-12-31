"use client";

import { useState } from "react";

const PRIORITY_LABELS = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

function formatAddedDate(dateValue) {
  if (!dateValue) {
    return "";
  }
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function TaskItem({ task, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [priority, setPriority] = useState(task.priority);
  const [busy, setBusy] = useState(false);

  function startEdit() {
    setTitle(task.title);
    setDescription(task.description || "");
    setPriority(task.priority);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
  }

  async function handleSave(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      return;
    }

    setBusy(true);
    try {
      await onUpdate(task.id, {
        title: trimmedTitle,
        description: description.trim(),
        priority,
      });
      setEditing(false);
    } catch {
      // Error is shown by the parent page.
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleComplete() {
    setBusy(true);
    try {
      await onUpdate(task.id, { completed: !task.completed });
    } catch {
      // Error is shown by the parent page.
    } finally {
      setBusy(false);
    }
  }

  async function handlePriorityChange(event) {
    const nextPriority = event.target.value;
    setBusy(true);
    try {
      await onUpdate(task.id, { priority: nextPriority });
    } catch {
      // Error is shown by the parent page.
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(`Delete "${task.title}"?`);
    if (!confirmed) {
      return;
    }

    setBusy(true);
    try {
      await onDelete(task.id);
    } catch {
      // Error is shown by the parent page.
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <li className="card task-item">
        <form onSubmit={handleSave} className="stack">
          <div className="form-row">
            <label className="field form-grow">
              <span>Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                required
              />
            </label>

            <label className="field priority-field">
              <span>Priority</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Description</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <div className="task-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={cancelEdit}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  const badgeLabel = PRIORITY_LABELS[task.priority] || task.priority;
  const addedDate = formatAddedDate(task.created_at);

  return (
    <li className={`card task-item ${task.completed ? "task-completed" : ""}`}>
      <div className="task-main">
        <input
          type="checkbox"
          className="task-checkbox"
          checked={task.completed}
          onChange={handleToggleComplete}
          disabled={busy}
          aria-label={`Mark "${task.title}" as ${task.completed ? "incomplete" : "completed"}`}
        />

        <div className="task-content">
          <div className="task-title-row">
            <span className="task-title">{task.title}</span>
            <span className={`priority-badge priority-${task.priority}`}>
              {badgeLabel}
            </span>
          </div>
          {task.description && <p className="task-description">{task.description}</p>}
          {addedDate && <p className="task-meta">Added on {addedDate}</p>}
        </div>
      </div>

      <div className="task-controls">
        <select
          className="priority-select"
          value={task.priority}
          onChange={handlePriorityChange}
          disabled={busy}
          aria-label={`Change priority for "${task.title}"`}
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={startEdit}
          disabled={busy}
        >
          Edit
        </button>

        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={handleDelete}
          disabled={busy}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
