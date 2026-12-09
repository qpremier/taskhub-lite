import WorkspaceGate from '../auth/WorkspaceGate.jsx'
import TeamChat from '../features/chat/TeamChat.jsx'

export default function Chat({ db }) {
  return (
    <WorkspaceGate title="Team chat">
      {({ user, profile }) => (
        <TeamChat key={user.uid} db={db} uid={user.uid} displayName={profile.displayName} />
      )}
    </WorkspaceGate>
  )
}
