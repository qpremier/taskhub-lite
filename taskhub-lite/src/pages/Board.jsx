import WorkspaceGate from '../auth/WorkspaceGate.jsx'
import TaskBoard from '../features/tasks/TaskBoard.jsx'

export default function Board({ db }) {
  return (
    <WorkspaceGate title="Workspace">
      {({ user, profile }) => (
        <TaskBoard key={user.uid + ':' + profile.role} db={db} uid={user.uid} role={profile.role} />
      )}
    </WorkspaceGate>
  )
}
