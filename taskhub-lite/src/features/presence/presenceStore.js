import { onDisconnect, onValue, ref, serverTimestamp, set } from 'firebase/database'

const signOutTimeout = 2500

export function startPresence(database, uid, handlers) {
  const mine = ref(database, `presence/${uid}`)
  const disconnect = onDisconnect(mine)
  let connected = false
  let stopped = false
  let connectionVersion = 0

  function record(online) {
    return { online, lastSeen: serverTimestamp() }
  }

  const unsubscribeConnection = onValue(ref(database, '.info/connected'), async snapshot => {
    if (stopped) return
    connected = snapshot.val() === true
    const version = ++connectionVersion
    handlers.onConnection(connected)
    if (!connected) return

    try {
      // The server must acknowledge the offline action before we announce online.
      await disconnect.set(record(false))
      if (stopped || version !== connectionVersion) return
      await set(mine, record(true))
      if (!stopped && version === connectionVersion) handlers.onWriteError(null)
    } catch (error) {
      if (!stopped && version === connectionVersion) handlers.onWriteError(error)
    }
  })

  const unsubscribeList = onValue(ref(database, 'presence'), snapshot => {
    if (!stopped) handlers.onList(snapshot.val() ?? {})
  }, error => {
    if (!stopped) handlers.onReadError(error)
  })

  function stop() {
    if (stopped) return
    stopped = true
    unsubscribeConnection()
    unsubscribeList()
  }

  async function markOffline() {
    stop()
    if (!connected) return

    let timer
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Presence cleanup timed out.')), signOutTimeout)
    })
    try {
      await Promise.race([set(mine, record(false)), deadline])
      await Promise.race([disconnect.cancel(), deadline])
    } finally {
      clearTimeout(timer)
    }
  }

  return { stop, markOffline }
}
