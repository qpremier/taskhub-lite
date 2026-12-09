import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import { startPresence } from './presenceStore.js'
import { PresenceContext } from './usePresence.js'

export default function PresenceProvider({ database, children }) {
  const { status, user } = useAuth()
  const uid = status === 'approved' ? user.uid : null
  const activeSession = useRef(null)
  const [feed, setFeed] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const current = feed?.uid === uid && feed?.attempt === attempt ? feed : null

  useEffect(() => {
    if (!database || !uid) return

    let active = true
    function update(fields) {
      if (!active) return
      setFeed(previous => ({
        ...(previous?.uid === uid && previous?.attempt === attempt ? previous : {}),
        uid, attempt, ...fields,
      }))
    }

    const session = startPresence(database, uid, {
      onConnection: connected => update({ connected }),
      onList: presence => update({ presence, readError: null }),
      onReadError: readError => update({ presence: null, readError }),
      onWriteError: writeError => update({ writeError }),
    })
    activeSession.current = session

    return () => {
      active = false
      session.stop()
      activeSession.current = null
    }
  }, [database, uid, attempt])

  const value = {
    configured: !!database,
    presence: current?.presence,
    connected: current?.connected,
    error: current?.readError || current?.writeError,
    markOffline: () => {
      const session = activeSession.current
      activeSession.current = null
      return session?.markOffline()
    },
    retry: () => {
      if (activeSession.current) setAttempt(version => version + 1)
    },
    resume: () => setAttempt(version => version + 1),
  }

  return <PresenceContext.Provider value={value}>{children}</PresenceContext.Provider>
}
