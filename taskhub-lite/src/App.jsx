import { useEffect, useState } from 'react'
import { FirebaseError } from 'firebase/app'

function App() {
  const [client, setClient] = useState(null)
  const [setupError, setSetupError] = useState('')
  const [checking, setChecking] = useState(false)
  const [checkResult, setCheckResult] = useState('')

  useEffect(() => {
    let active = true

    // Loading the module separately lets the setup page report configuration errors.
    import('./lib/firebase.js').then(
      (firebase) => {
        if (active) setClient(firebase)
      },
      (error) => {
        if (active) {
          setSetupError(error instanceof Error ? error.message : 'Firebase could not start.')
        }
      },
    )

    return () => {
      active = false
    }
  }, [])

  async function checkFirestore() {
    if (!client || checking) return

    setChecking(true)
    setCheckResult('Checking Firestore…')

    try {
      await client.auth.authStateReady()
      if (client.auth.currentUser) {
        setCheckResult('Open this page in a signed-out browser profile to run this check.')
        return
      }

      const { doc, getDocFromServer } = await import('firebase/firestore')
      await getDocFromServer(doc(client.db, 'milestoneChecks', 'setup'))
      setCheckResult('Firestore allowed the read. Check the rules in the Firebase console.')
    } catch (error) {
      if (error instanceof FirebaseError && error.code === 'permission-denied') {
        setCheckResult('Expected result. Firestore denied the signed-out read (permission-denied).')
      } else {
        const detail = error instanceof FirebaseError ? ` (${error.code})` : ''
        setCheckResult(`Could not verify Firestore${detail}. Check your network, project ID, and default database.`)
      }
    } finally {
      setChecking(false)
    }
  }

  return (
    <main>
      <h1>TaskHub Lite</h1>
      <section aria-labelledby="setup-title">
        <h2 id="setup-title">Milestone 01 · Firebase setup</h2>
        {setupError ? (
          <div role="alert">
            <p>{setupError}</p>
            <p>Copy your web app settings into <code>.env.local</code> and restart Vite.</p>
          </div>
        ) : (
          <p role="status">
            {client
              ? <>Auth and Firestore initialized for <code>{client.app.options.projectId}</code>.</>
              : 'Initializing Firebase…'}
          </p>
        )}
        {client && (
          <>
            <button type="button" disabled={checking} onClick={checkFirestore}>
              Check Firestore access
            </button>
            <p role="status">{checkResult}</p>
          </>
        )}
      </section>
    </main>
  )
}

export default App
