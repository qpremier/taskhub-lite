import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import TaskBoard from '../features/tasks/TaskBoard.jsx'

export default function Board({ db }) {
  const { user, status, profile, errorCode } = useAuth()

  if (status === 'loading-auth') return <p role="status">Checking your session…</p>
  if (!user) return <Navigate to="/login" replace />

  return (
    <section aria-labelledby="workspace-title">
      <h2 id="workspace-title">Workspace</h2>
      <p>Signed in as <strong>{user.email || user.uid}</strong></p>
      {status === 'loading-membership' && <p role="status">Waiting for Firestore to confirm your membership…</p>}
      {status === 'pending' && <p role="status">Access pending. Ask the workspace admin to approve your account.</p>}
      {status === 'membership-error' && (
        <div role="alert">
          <p>Workspace access could not be verified ({errorCode}).</p>
          {errorCode === 'permission-denied' && (
            <p>Sign-in succeeded. Check that the Milestone 04 rules are published in the Firebase project used by this app.</p>
          )}
        </div>
      )}
      {status === 'approved' && (
        <>
          <p>Workspace access granted to <strong>{profile.displayName || user.email || user.uid}</strong> ({profile.role}).</p>
          <TaskBoard key={user.uid + ':' + profile.role} db={db} uid={user.uid} role={profile.role} />
        </>
      )}
    </section>
  )
}
