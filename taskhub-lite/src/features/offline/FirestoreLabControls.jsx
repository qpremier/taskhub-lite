import { useState } from 'react'
import { disableNetwork, enableNetwork, waitForPendingWrites } from 'firebase/firestore'
import { useAuth } from '../../auth/useAuth.js'
import { readLabSettings, saveLabSettings } from './firestoreLabSettings.js'

export default function FirestoreLabControls({ db }) {
  const { user, status } = useAuth()
  const [settings, setSettings] = useState(readLabSettings)
  const [trusted, setTrusted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!user || (status !== 'approved' && status !== 'cached-preview' && !settings.offline)) return null

  async function toggleNetwork() {
    setBusy(true)
    setError('')
    const next = { ...settings, offline: !settings.offline }

    try {
      await (next.offline ? disableNetwork(db) : enableNetwork(db))
      setSettings(next)
      saveLabSettings(next)
    } catch (problem) {
      setError(problem.code ? `Firestore returned ${problem.code}.` : 'The browser could not save the test setting for reload.')
    } finally {
      setBusy(false)
    }
  }

  async function switchCache() {
    setBusy(true)
    setError('')
    try {
      await waitForPendingWrites(db)
      saveLabSettings({ ...settings, persistent: !settings.persistent })
      window.location.reload()
    } catch (problem) {
      setError(problem.code ? `Could not switch caches (${problem.code}).` : 'The browser could not save the cache setting.')
      setBusy(false)
    }
  }

  function keepPausedOnReload(checked) {
    const next = { ...settings, keepPausedOnReload: checked }
    try {
      saveLabSettings(next)
      setSettings(next)
      setError('')
    } catch {
      setError('The browser could not save the test setting for reload.')
    }
  }

  return (
    <details className="firestore-lab" open={settings.offline || undefined}>
      <summary>Firestore offline lab</summary>
      <p role="status">
        {settings.persistent ? 'Persistent cache (IndexedDB)' : 'Memory cache'} ·{' '}
        {settings.offline ? 'Firestore network paused' : 'Firestore network enabled'}
      </p>
      {settings.offline && status === 'loading-membership' && (
        <p>Reconnect Firestore and wait for your tasks to load. Keep this tab open when you pause Firestore again.</p>
      )}
      <div className="task-actions">
        <button type="button" className="secondary-button" disabled={busy} onClick={toggleNetwork}>
          {settings.offline ? 'Reconnect Firestore' : 'Go offline (Firestore)'}
        </button>
        <button type="button" className="secondary-button" onClick={switchCache}
          disabled={busy || settings.offline || (!settings.persistent && !trusted)}>
          {settings.persistent ? 'Use memory cache and reload' : 'Use persistent cache and reload'}
        </button>
      </div>
      {!settings.persistent && (
        <>
          <label className="firestore-trust">
            <input type="checkbox" checked={settings.keepPausedOnReload}
              onChange={event => keepPausedOnReload(event.target.checked)} />
            Keep Firestore paused on reload for the cache test.
          </label>
          <label className="firestore-trust">
            <input type="checkbox" checked={trusted} onChange={event => setTrusted(event.target.checked)} />
            I’m using a trusted, dedicated browser profile for this test.
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  )
}
