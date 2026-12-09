const storageKey = 'taskhub-firestore-lab'
let offlineInTab

export function readLabSettings() {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(storageKey))
      const persistent = saved?.persistent === true
      const keepPausedOnReload = saved?.keepPausedOnReload === true
      return {
        offline: offlineInTab ?? (saved?.offline === true && (persistent || keepPausedOnReload)),
        persistent,
        keepPausedOnReload,
      }
    } catch {
      // A browser can block session storage. Start with the normal cache in that case.
    }
  }
  return { offline: offlineInTab ?? false, persistent: false, keepPausedOnReload: false }
}

export function saveLabSettings(settings) {
  offlineInTab = settings.offline
  window.sessionStorage.setItem(storageKey, JSON.stringify({
    ...settings,
    offline: settings.offline && (settings.persistent || settings.keepPausedOnReload),
  }))
}
