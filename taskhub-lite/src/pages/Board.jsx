import WorkspaceGate from '../auth/WorkspaceGate.jsx'
import TaskBoard from '../features/tasks/TaskBoard.jsx'
import FirestoreLabControls from '../features/offline/FirestoreLabControls.jsx'

export default function Board({ db }) {
  return (
    <>
      {import.meta.env.DEV && <FirestoreLabControls db={db} />}
      <WorkspaceGate title="Workspace" allowCachedPreview={import.meta.env.DEV}>
        {({ user, profile, readOnly }) => (
          <TaskBoard key={user.uid + ':' + profile.role} db={db} uid={user.uid} role={profile.role} readOnly={readOnly} />
        )}
      </WorkspaceGate>
    </>
  )
}
