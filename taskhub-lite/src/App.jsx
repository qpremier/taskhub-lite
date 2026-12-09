import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import AuthProvider from './auth/AuthProvider.jsx'
import { useAuth } from './auth/useAuth.js'
import PresenceProvider from './features/presence/PresenceProvider.jsx'
import { usePresence } from './features/presence/usePresence.js'
import AuthForm from './pages/AuthForm.jsx'
import Board from './pages/Board.jsx'
import Chat from './pages/Chat.jsx'
import Setup from './pages/Setup.jsx'

function SignOutButton() {
  const { auth, user } = useAuth()
  const { markOffline, resume } = usePresence()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [presenceWarning, setPresenceWarning] = useState(false)

  if (!user) return presenceWarning && <p role="status">Signed out. The offline status could not be confirmed.</p>

  async function handleSignOut() {
    setBusy(true)
    setError('')
    setPresenceWarning(false)
    try {
      try {
        await markOffline()
      } catch {
        setPresenceWarning(true)
      }
      await signOut(auth)
    } catch {
      resume()
      setError('Sign-out failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" disabled={busy} onClick={handleSignOut}>Sign out</button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}

function App() {
  const [client, setClient] = useState(null)
  const [setupError, setSetupError] = useState('')

  useEffect(() => {
    let active = true
    import('./lib/firebase.js').then(async firebase => {
      await firebase.firestoreReady
      if (active) setClient(firebase)
    }).catch(error => {
      if (active) setSetupError(error.message || 'Firebase could not start.')
    })
    return () => { active = false }
  }, [])

  return (
    <main>
      <h1>TaskHub Lite</h1>
      {setupError && (
        <section role="alert">
          <h2>Firebase setup</h2>
          <p>{setupError}</p>
          <p>Copy your web app settings into <code>.env.local</code> and restart Vite.</p>
        </section>
      )}
      {!setupError && !client && <p role="status">Initializing Firebase…</p>}
      {client && (
        <BrowserRouter>
          <AuthProvider client={client}>
            <PresenceProvider database={client.rtdb}>
              <nav aria-label="Main navigation">
                <Link to="/board">Workspace</Link>
                <Link to="/chat">Team chat</Link>
                <Link to="/setup">Firebase setup</Link>
                <SignOutButton />
              </nav>
              <Routes>
                <Route path="/login" element={<AuthForm key="login" />} />
                <Route path="/register" element={<AuthForm key="register" register />} />
                <Route path="/board" element={<Board db={client.db} />} />
                <Route path="/chat" element={<Chat db={client.db} />} />
                <Route path="/setup" element={<Setup client={client} />} />
                <Route path="*" element={<Navigate to="/board" replace />} />
              </Routes>
            </PresenceProvider>
          </AuthProvider>
        </BrowserRouter>
      )}
    </main>
  )
}

export default App
