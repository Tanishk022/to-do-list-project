"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import TaskForm from "../../components/TaskForm";
import TaskItem from "../../components/TaskItem";
import {
  createTask,
  deleteTask,
  getTasks,
  getToken,
  signout,
  updateTask,
} from "../../lib/api";

export default function TasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [greeting, setGreeting] = useState("");
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    if (hour < 12) {
      setGreeting("Good morning");
    } else if (hour < 17) {
      setGreeting("Good afternoon");
    } else {
      setGreeting("Good evening");
    }

    setTodayLabel(
      now.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/signin");
      return;
    }

    let cancelled = false;

    async function loadTasks() {
      setLoading(true);
      setError("");
      try {
        const data = await getTasks();
        if (!cancelled) {
          setTasks(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load tasks.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleAddTask(newTask) {
    setError("");
    try {
      const created = await createTask(newTask);
      setTasks((prev) => [created, ...prev]);
    } catch (err) {
      setError(err.message || "Failed to add task.");
      throw err;
    }
  }

  async function handleUpdateTask(id, updates) {
    setError("");
    try {
      const updated = await updateTask(id, updates);
      setTasks((prev) => prev.map((task) => (task.id === id ? updated : task)));
    } catch (err) {
      setError(err.message || "Failed to update task.");
      throw err;
    }
  }

  async function handleDeleteTask(id) {
    setError("");
    try {
      await deleteTask(id);
      setTasks((prev) => prev.filter((task) => task.id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete task.");
      throw err;
    }
  }

  function handleSignout() {
    signout();
    router.replace("/signin");
  }

  const totalCount = tasks.length;
  const completedCount = tasks.filter((task) => task.completed).length;
  const pendingCount = totalCount - completedCount;

  return (
    <main className="page-container">
      <header className="tasks-header">
        <div>
          <h1>{greeting || "My Tasks"}</h1>
          <p className="subtitle">
            {todayLabel ? `${todayLabel} — Keep track of what matters most.` : "Keep track of what matters most."}
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleSignout}>
          Sign out
        </button>
      </header>

      <section className="stats-grid" aria-label="Task summary">
        <div className="card stat-card stat-total">
          <span className="stat-label">Total</span>
          <span className="stat-value">{totalCount}</span>
        </div>
        <div className="card stat-card stat-pending">
          <span className="stat-label">Pending</span>
          <span className="stat-value">{pendingCount}</span>
        </div>
        <div className="card stat-card stat-completed">
          <span className="stat-label">Completed</span>
          <span className="stat-value">{completedCount}</span>
        </div>
      </section>

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <TaskForm onAdd={handleAddTask} />

      <section className="tasks-section" aria-label="Task list">
        {loading ? (
          <div className="card state-box">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="card state-box empty-state">
            <div className="empty-icon" aria-hidden="true">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <p className="empty-title">You’re all caught up!</p>
            <p className="empty-text">No tasks yet. Add your first task above to get started.</p>
          </div>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onUpdate={handleUpdateTask}
                onDelete={handleDeleteTask}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
