import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'

export default function Board() {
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
            <p>Sign-in succeeded. This denial is expected with the Milestone 01 rules. Milestone 04 allows signed-in users to read their own membership records.</p>
          )}
        </div>
      )}
      {status === 'approved' && (
        <p>Workspace access granted to <strong>{profile.displayName || user.email || user.uid}</strong> ({profile.role}).</p>
      )}
    </section>
  )
}
