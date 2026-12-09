import { useEffect, useState } from 'react'
import TaskEditor from './TaskEditor.jsx'
import { createTask, deleteTask, loadBoard, statuses, updateTask } from './taskStore.js'

function describeError(error) {
  if (error.code === 'permission-denied') return 'Firestore denied access. Check your role, assignment, and the deployed rules.'
  if (error.code === 'unavailable') return 'Firestore is unavailable. Check your connection and try again.'
  if (error.code === 'not-found') return 'This task no longer exists. Refresh the board.'
  return error.code ? `Firestore returned ${error.code}.` : 'Please try again.'
}

export default function TaskBoard({ db, uid, role }) {
  const [board, setBoard] = useState(null)
  const [loadVersion, setLoadVersion] = useState(0)
  const [loadError, setLoadError] = useState('')
  const [writeError, setWriteError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [editor, setEditor] = useState(null)
  const admin = role === 'admin'

  useEffect(() => {
    let active = true
    loadBoard(db).then(
      (data) => { if (active) setBoard(data) },
      (error) => { if (active) setLoadError(`Could not load the board. ${describeError(error)}`) },
    )
    return () => { active = false }
  }, [db, loadVersion])

  function refresh() {
    setBoard(null)
    setEditor(null)
    setLoadError('')
    setWriteError('')
    setNotice('')
    setLoadVersion(version => version + 1)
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

  async function patchTask(id, fields) {
    await updateTask(db, id, fields)
    setBoard(previous => ({
      ...previous,
      tasks: previous.tasks.map(task => task.id === id ? { ...task, ...fields } : task),
    }))
  }

  function saveTask(fields) {
    if (!admin || busy || !editor) return
    void commit(async () => {
      if (editor.task) {
        await patchTask(editor.task.id, fields)
      } else {
        const task = await createTask(db, fields, uid)
        setBoard(previous => ({ ...previous, tasks: [...previous.tasks, task] }))
      }
      setEditor(null)
    }, editor.task ? 'Task updated.' : 'Task created.')
  }

  function changeStatus(task, status) {
    if (busy || (!admin && task.assignedTo !== uid) || !statuses.some(option => option.value === status)) return
    void commit(() => patchTask(task.id, { status }), 'Task status updated.')
  }

  function removeTask(task) {
    if (!admin || busy || !window.confirm(`Delete “${task.title}”?`)) return
    void commit(async () => {
      await deleteTask(db, task.id)
      setBoard(previous => ({ ...previous, tasks: previous.tasks.filter(item => item.id !== task.id) }))
      if (editor?.task?.id === task.id) setEditor(null)
    }, 'Task deleted.')
  }

  return (
    <div className="task-board">
      <div className="task-toolbar">
        <h3>Task board</h3>
        <div className="task-actions">
          <button type="button" className="secondary-button" disabled={busy || (!board && !loadError)} onClick={refresh}>
            Refresh board
          </button>
          {admin && board && !editor && (
            <button type="button" disabled={busy} onClick={() => setEditor({})}>Add task</button>
          )}
        </div>
      </div>
      {loadError && <p role="alert">{loadError}</p>}
      {!board && !loadError && <p role="status">Loading tasks and members…</p>}
      {writeError && <p role="alert">{writeError}</p>}
      {(busy || notice) && <p role="status">{busy ? 'Saving to Firestore…' : notice}</p>}
      {admin && board && editor && (
        <TaskEditor
          key={editor.task?.id || 'new'}
          task={editor.task}
          members={board.members}
          busy={busy}
          onSave={saveTask}
          onCancel={() => { setEditor(null); setWriteError('') }}
        />
      )}
      {board && (
        <div className="task-columns">
          {statuses.map(({ value, label }) => {
            const tasks = board.tasks.filter(task => task.status === value)
            return (
              <section key={value} className="task-column" aria-label={label}>
                <h4>{label} <span>{tasks.length}</span></h4>
                {tasks.length === 0 && <p className="task-empty">No tasks</p>}
                {tasks.map(task => (
                  <article key={task.id} className="task-card">
                    <h5>{task.title}</h5>
                    {task.description && <p className="task-description">{task.description}</p>}
                    <p className="task-meta">{board.members.get(task.assignedTo) || 'Former member'} · {task.priority} priority</p>
                    {(admin || task.assignedTo === uid) && (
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
