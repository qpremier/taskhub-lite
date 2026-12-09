import { useEffect, useState } from 'react'
import TaskEditor from './TaskEditor.jsx'
import TaskList from './TaskList.jsx'
import TaskReadError from './TaskReadError.jsx'
import { loadMembers } from '../../lib/members.js'
import MemberPresence from '../presence/MemberPresence.jsx'
import { createTask, deleteTask, liveTaskLimit, priorities, statuses, updateTask, watchTasks } from './taskStore.js'

function describeError(error) {
  if (error.code === 'permission-denied') return 'Firestore denied access. Check your role, assignment, and the deployed rules.'
  if (error.code === 'unavailable') return 'Firestore is unavailable. Check your connection and try again.'
  if (error.code === 'not-found') return 'This task no longer exists.'
  return error.code ? `Firestore returned ${error.code}.` : 'Please try again.'
}

export default function TaskBoard({ db, uid, role, readOnly = false }) {
  const [members, setMembers] = useState(null)
  const [directoryError, setDirectoryError] = useState(null)
  const [directoryRetry, setDirectoryRetry] = useState(0)
  const [filters, setFilters] = useState({ status: '', priority: '' })
  const [view, setView] = useState('board')
  const [subscription, setSubscription] = useState(null)
  const [listenerRetry, setListenerRetry] = useState(0)
  const [writeError, setWriteError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingStatuses, setPendingStatuses] = useState(0)
  const [editor, setEditor] = useState(null)
  const admin = !readOnly && role === 'admin'
  const live = subscription?.filters === filters ? subscription : null

  useEffect(() => {
    let active = true
    loadMembers(db, { allowCache: true }).then(
      (data) => { if (active) setMembers(data) },
      (error) => { if (active) setDirectoryError(error) },
    )
    return () => { active = false }
  }, [db, directoryRetry])

  useEffect(() => {
    if (view !== 'board') return

    // Firestore sends the initial result and each change until we unsubscribe.
    return watchTasks(db, filters,
      result => setSubscription({ ...result, filters }),
      error => setSubscription({ error, filters }),
    )
  }, [db, filters, view, listenerRetry])

  function changeView(nextView) {
    setSubscription(null)
    setView(nextView)
  }

  async function commit(write, message) {
    setBusy(true)
    setWriteError('')
    setNotice('')
    try {
      await write()
      setNotice(message)
    } catch (error) {
      setWriteError(`Could not save the change. ${describeError(error)}`)
    } finally {
      setBusy(false)
    }
  }

  function saveTask(fields) {
    if (!admin || busy || !editor) return
    void commit(async () => {
      if (editor.task) {
        await updateTask(db, editor.task.id, fields)
      } else {
        await createTask(db, fields, uid)
      }
      setEditor(null)
    }, editor.task ? 'Task updated.' : 'Task created.')
  }

  function changeStatus(task, status) {
    if (readOnly || busy || (!admin && task.assignedTo !== uid) || !statuses.some(option => option.value === status)) return

    setWriteError('')
    setNotice('')
    setPendingStatuses(count => count + 1)
    // The listener renders the local update while this promise waits for the server.
    void updateTask(db, task.id, { status })
      .then(() => setNotice('Task status synced.'))
      .catch(error => setWriteError(`Could not sync the status change. ${describeError(error)}`))
      .finally(() => setPendingStatuses(count => count - 1))
  }

  function removeTask(task) {
    if (!admin || busy || !window.confirm(`Delete “${task.title}”?`)) return
    void commit(async () => {
      await deleteTask(db, task.id)
      if (editor?.task?.id === task.id) setEditor(null)
    }, 'Task deleted.')
  }

  return (
    <div className="task-board">
      {!readOnly && <MemberPresence members={members} />}
      <div className="task-toolbar">
        <h3>Tasks</h3>
        <div className="task-actions">
          <button type="button" className={view === 'board' ? undefined : 'secondary-button'}
            aria-pressed={view === 'board'} disabled={busy || !!editor}
            onClick={() => { if (view !== 'board') changeView('board') }}>Live board</button>
          {!readOnly && (
            <button type="button" className={view === 'list' ? undefined : 'secondary-button'}
              aria-pressed={view === 'list'} disabled={busy || !!editor}
              onClick={() => { if (view !== 'list') changeView('list') }}>Task list</button>
          )}
          {view === 'board' && admin && members && !editor && (
            <button type="button" disabled={busy} onClick={() => setEditor({})}>Add task</button>
          )}
        </div>
      </div>
      <div className="task-filters">
        <label>
          Status filter
          <select value={filters.status} onChange={event => setFilters({ ...filters, status: event.target.value })}>
            <option value="">All statuses</option>
            {statuses.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label>
          Priority filter
          <select value={filters.priority} onChange={event => setFilters({ ...filters, priority: event.target.value })}>
            <option value="">All priorities</option>
            {priorities.map(priority => <option key={priority} value={priority}>{priority}</option>)}
          </select>
        </label>
      </div>
      {directoryError && <TaskReadError error={directoryError} onRetry={() => {
        setDirectoryError(null)
        setDirectoryRetry(version => version + 1)
      }}>Could not load workspace members.</TaskReadError>}
      {!members && !directoryError && <p role="status">Loading workspace members…</p>}
      {writeError && <p role="alert">{writeError}</p>}
      {(busy || notice) && <p role="status">{busy ? 'Saving to Firestore…' : notice}</p>}
      {(live?.hasPendingWrites || pendingStatuses > 0) && <p role="status">Changes pending sync.</p>}
      {admin && members && editor && (
        <TaskEditor
          key={editor.task?.id || 'new'}
          task={editor.task}
          members={members}
          busy={busy}
          onSave={saveTask}
          onCancel={() => { setEditor(null); setWriteError('') }}
        />
      )}
      {view === 'list' && members && <TaskList key={`${filters.status}:${filters.priority}`} db={db} filters={filters} members={members} />}
      {view === 'board' && !live && <p role="status">Connecting to the live board…</p>}
      {view === 'board' && live?.error && <TaskReadError error={live.error} onRetry={() => {
        setSubscription(null)
        setListenerRetry(version => version + 1)
      }}>Could not listen for task changes.</TaskReadError>}
      {view === 'board' && live?.fromCache && <p role="status">Showing cached tasks while waiting for Firestore.</p>}
      {view === 'board' && live?.tasks?.length === liveTaskLimit && (
        <p>Showing the {liveTaskLimit} most recently updated matching tasks. Open Task list to see more.</p>
      )}
      {view === 'board' && live?.tasks && (
        <div className="task-columns">
          {statuses.map(({ value, label }) => {
            const tasks = live.tasks.filter(task => task.status === value)
            return (
              <section key={value} className="task-column" aria-label={label}>
                <h4>{label} <span>{tasks.length}</span></h4>
                {tasks.length === 0 && <p className="task-empty">No tasks</p>}
                {tasks.map(task => (
                  <article key={task.id} className="task-card">
                    <h5>{task.title}</h5>
                    {task.description && <p className="task-description">{task.description}</p>}
                    <p className="task-meta">{members?.get(task.assignedTo) || 'Assignee unavailable'} · {task.priority} priority</p>
                    {task.pending && <p className="task-meta">Pending sync</p>}
                    {!readOnly && (admin || task.assignedTo === uid) && (
                      <label className="task-status">
                        Status
                        <select aria-label={`Status for ${task.title}`} value={task.status} disabled={busy}
                          onChange={event => changeStatus(task, event.target.value)}>
                          {statuses.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                      </label>
                    )}
                    {admin && (
                      <div className="task-actions">
                        <button type="button" className="secondary-button" disabled={busy} onClick={() => setEditor({ task })}>Edit</button>
                        <button type="button" className="delete-button" disabled={busy} onClick={() => removeTask(task)}>Delete</button>
                      </div>
                    )}
                  </article>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
