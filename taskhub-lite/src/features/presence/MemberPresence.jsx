import { usePresence } from './usePresence.js'

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' })

export default function MemberPresence({ members }) {
  const { configured, connected, presence, error, retry } = usePresence()

  return (
    <aside className="member-presence" aria-label="Member presence">
      <h3>Member presence</h3>
      {!configured && <p>Add the Realtime Database URL in <code>.env.local</code> to enable presence.</p>}
      {error && (
        <div role="alert">
          <p>Could not update presence{error.code ? ` (${error.code})` : ''}. Check the Realtime Database rules and member allowlist.</p>
          <button type="button" className="secondary-button" onClick={retry}>Retry presence</button>
        </div>
      )}
      {configured && !error && !presence && <p role="status">Connecting to presence…</p>}
      {presence && connected === false && <p role="status">Connection lost. Showing last known statuses.</p>}
      {presence && members && (
        <ul>
          {[...members].map(([uid, name]) => {
            const entry = presence[uid]
            const online = entry?.online === true
            const lastSeen = new Date(entry?.lastSeen)
            const hasLastSeen = Number.isFinite(entry?.lastSeen) && Number.isFinite(lastSeen.getTime())
            return (
              <li key={uid}>
                <strong>{name}</strong>
                <span className={online ? 'presence-online' : 'presence-offline'}>{online ? 'Online' : 'Offline'}</span>
                {!online && hasLastSeen && <span>Last seen <time dateTime={lastSeen.toISOString()}>{timeFormat.format(lastSeen)}</time></span>}
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
