import { useState } from 'react'
import { FirebaseError } from 'firebase/app'
import { doc, getDocFromServer } from 'firebase/firestore'

export default function Setup({ client }) {
  const [checking, setChecking] = useState(false)
  const [checkResult, setCheckResult] = useState('')

  async function checkFirestore() {
    if (checking) return

    setChecking(true)
    setCheckResult('Checking Firestore…')

    try {
      await client.auth.authStateReady()
      if (client.auth.currentUser) {
        setCheckResult('Open this page in a signed-out browser profile to run this check.')
        return
      }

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
    <section aria-labelledby="setup-title">
      <h2 id="setup-title">Milestone 01 · Firebase setup</h2>
      <p>Auth and Firestore initialized for <code>{client.app.options.projectId}</code>.</p>
      <button type="button" disabled={checking} onClick={checkFirestore}>
        Check Firestore access
      </button>
      <p role="status">{checkResult}</p>
    </section>
  )
}

