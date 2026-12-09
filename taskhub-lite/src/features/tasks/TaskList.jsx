import { useEffect, useState } from 'react'
import TaskReadError from './TaskReadError.jsx'
import { loadTaskPage, statuses, taskPageSize } from './taskStore.js'

export default function TaskList({ db, filters, members }) {
  const [cursors, setCursors] = useState([null])
  const [page, setPage] = useState(null)
  const [error, setError] = useState(null)
  const [requestVersion, setRequestVersion] = useState(0)
  const cursor = cursors.at(-1)

  useEffect(() => {
    let active = true
    loadTaskPage(db, filters, cursor).then(
      data => { if (active) setPage(data) },
      problem => { if (active) setError(problem) },
    )
    return () => { active = false }
  }, [db, filters, cursor, requestVersion])

  function load(nextCursors) {
    setPage(null)
    setError(null)
    setCursors(nextCursors)
    setRequestVersion(version => version + 1)
  }

  return (
    <div>
      <div className="task-toolbar">
        <p>Page {cursors.length} · Newest updates first</p>
        <button type="button" className="secondary-button" onClick={() => load([null])}>Refresh list</button>
      </div>
      {error && <TaskReadError error={error} onRetry={() => load(cursors)}>Could not load this task page.</TaskReadError>}
      {!page && !error && <p role="status">Loading tasks…</p>}
      {page?.tasks.length === 0 && (
        <p>{cursors.length > 1 ? 'No more matching tasks.' : 'No tasks match these filters.'}</p>
      )}
      {!!page?.tasks.length && (
        <ul className="task-list">
          {page.tasks.map(task => (
            <li key={task.id} className="task-card">
              <strong>{task.title}</strong>
              <p className="task-meta">
                {statuses.find(status => status.value === task.status)?.label || task.status}
                {' · '}{task.priority} priority{' · '}{members.get(task.assignedTo) || 'Former member'}
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="task-actions" aria-label="Task list pagination" role="group">
        <button type="button" className="secondary-button" disabled={cursors.length === 1 || (!page && !error)}
          onClick={() => load(cursors.slice(0, -1))}>Previous</button>
        <button type="button" className="secondary-button" disabled={page?.tasks.length !== taskPageSize}
          onClick={() => load([...cursors, page.last])}>Next</button>
      </div>
    </div>
  )
}
