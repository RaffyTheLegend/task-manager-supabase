'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Task } from '@/lib/types'

interface TaskListProps {
  initialTasks: Task[]
  userId: string
  userEmail: string
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function TaskList({
  initialTasks,
  userId,
  userEmail,
}: TaskListProps) {
  const router = useRouter()
  // One Supabase client instance for the lifetime of this component.
  const supabase = useMemo(() => createClient(), [])

  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [newTitle, setNewTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const [live, setLive] = useState(false)

  // Realtime: keep this tab in sync with inserts/updates/deletes for this user.
  useEffect(() => {
    const channel = supabase
      .channel('tasks-realtime')
      .on<Task>(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setTasks((current) => {
            if (payload.eventType === 'INSERT') {
              const incoming = payload.new
              if (current.some((t) => t.id === incoming.id)) return current
              return [incoming, ...current].sort((a, b) =>
                a.created_at < b.created_at ? 1 : -1,
              )
            }
            if (payload.eventType === 'UPDATE') {
              const incoming = payload.new
              return current.map((t) => (t.id === incoming.id ? incoming : t))
            }
            if (payload.eventType === 'DELETE') {
              const removed = payload.old
              return current.filter((t) => t.id !== removed.id)
            }
            return current
          })
        },
      )
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED')
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [supabase, userId])

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = newTitle.trim()
    if (!title || adding) return

    setAdding(true)
    // The new row arrives in every open tab (including this one) via realtime.
    const { error } = await supabase
      .from('tasks')
      .insert({ title, status: 'todo', user_id: userId })

    if (!error) {
      setNewTitle('')
    }
    setAdding(false)
  }

  async function toggleStatus(task: Task) {
    const nextStatus = task.status === 'done' ? 'todo' : 'done'

    // Optimistic update for instant feedback; realtime reconciles afterwards.
    setTasks((current) =>
      current.map((t) =>
        t.id === task.id ? { ...t, status: nextStatus } : t,
      ),
    )

    const { error } = await supabase
      .from('tasks')
      .update({ status: nextStatus })
      .eq('id', task.id)

    if (error) {
      // Revert on failure.
      setTasks((current) =>
        current.map((t) =>
          t.id === task.id ? { ...t, status: task.status } : t,
        ),
      )
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <span className="brand">✓ Task Manager</span>
          <div className="user-box">
            <span className="user-email" title={userEmail}>
              {userEmail}
            </span>
            <button className="btn-ghost" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <div className="realtime-pill">
          <span className={`dot ${live ? 'live' : ''}`} />
          {live ? 'Realtime connected' : 'Connecting…'}
        </div>

        <form className="add-row" onSubmit={handleAdd}>
          <input
            className="input"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a new task…"
            maxLength={500}
            aria-label="New task title"
          />
          <button className="add-btn" type="submit" disabled={adding}>
            {adding ? 'Adding…' : 'Add task'}
          </button>
        </form>

        {tasks.length === 0 ? (
          <div className="empty">
            No tasks yet. Add your first one above ☝️
          </div>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => {
              const done = task.status === 'done'
              return (
                <li key={task.id}>
                  <button
                    className={`task ${done ? 'done' : ''}`}
                    onClick={() => toggleStatus(task)}
                    aria-pressed={done}
                  >
                    <span className="checkbox" aria-hidden="true">
                      {done && (
                        <svg viewBox="0 0 24 24" fill="none">
                          <path
                            d="M5 13l4 4L19 7"
                            stroke="#fff"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                    <span className="task-main">
                      <span className="task-title">{task.title}</span>
                      <span className="task-date">
                        {formatDate(task.created_at)}
                      </span>
                    </span>
                    <span className={`badge ${done ? 'done' : 'todo'}`}>
                      {done ? 'Done' : 'Todo'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </>
  )
}
