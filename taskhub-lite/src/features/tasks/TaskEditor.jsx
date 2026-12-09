import { useState } from 'react'
import { priorities } from './taskStore.js'

export default function TaskEditor({ task, members, busy, onSave, onCancel }) {
  const [validation, setValidation] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = form.get('title').trim()
    const description = form.get('description').trim()
    const priority = form.get('priority')
    const assignedTo = form.get('assignedTo')

    if (!title || title.length > 120 || description.length > 1000) {
      setValidation('Enter a title of 1–120 characters and a description of up to 1,000 characters.')
      return
    }
    if (!priorities.includes(priority) || !members.has(assignedTo)) {
      setValidation('Choose a valid priority and a workspace member.')
      return
    }

    setValidation('')
    onSave({ title, description, priority, assignedTo })
  }

  return (
    <form className="task-editor" onSubmit={handleSubmit}>
      <h3>{task ? 'Edit task' : 'New task'}</h3>
      <fieldset disabled={busy}>
        <label htmlFor="task-title">Title</label>
        <input id="task-title" name="title" defaultValue={task?.title} maxLength={120} required />
        <label htmlFor="task-description">Description</label>
        <textarea id="task-description" name="description" defaultValue={task?.description} maxLength={1000} rows={3} />
        <label htmlFor="task-priority">Priority</label>
        <select id="task-priority" name="priority" defaultValue={task?.priority || 'medium'}>
          {priorities.map(priority => <option key={priority} value={priority}>{priority}</option>)}
        </select>
        <label htmlFor="task-assignee">Assignee</label>
        <select id="task-assignee" name="assignedTo" defaultValue={members.has(task?.assignedTo) ? task.assignedTo : ''} required>
          <option value="" disabled>Choose a member</option>
          {[...members].map(([uid, name]) => <option key={uid} value={uid}>{name}</option>)}
        </select>
        {validation && <p role="alert">{validation}</p>}
        <div className="task-actions">
          <button type="submit">{task ? 'Save changes' : 'Create task'}</button>
          <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
        </div>
      </fieldset>
    </form>
  )
}
