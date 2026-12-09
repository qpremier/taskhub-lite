import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth'
import { useAuth } from '../auth/useAuth.js'

const errorMessages = {
  'auth/invalid-credential': 'Check your email and password and try again.',
  'auth/user-disabled': 'This account is disabled.',
  'auth/email-already-in-use': 'This email already has an account. Try signing in.',
  'auth/weak-password': 'Choose a password that meets the password requirements.',
  'auth/password-does-not-meet-requirements': 'Choose a password that meets the password requirements.',
  'auth/operation-not-allowed': 'Enable this sign-in provider in Firebase Authentication, then try again.',
  'auth/unauthorized-domain': 'Add this hostname to Authorized domains in Firebase Authentication settings.',
  'auth/popup-closed-by-user': 'The Google sign-in window was closed. You can try again.',
  'auth/popup-blocked': 'Allow pop-ups for this page and try Google sign-in again.',
  'auth/account-exists-with-different-credential': 'Sign in with the method you originally used for this email.',
  'auth/network-request-failed': 'The network request failed. Check your connection and try again.',
  'auth/too-many-requests': 'Too many attempts. Wait a little before trying again.',
}

export default function AuthForm({ register = false }) {
  const { auth, status, user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = register ? 'Create account' : 'Sign in'

  async function runAuthAction(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (error) {
      setError(errorMessages[error.code] || `Authentication failed (${error.code || 'unknown error'}).`)
    } finally {
      setBusy(false)
    }
  }

  function submitEmail(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = form.get('email').trim()
    const password = form.get('password')
    const authenticate = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword
    void runAuthAction(() => authenticate(auth, email, password))
  }

  if (status === 'loading-auth') return <p role="status">Checking your session…</p>
  if (user) return <Navigate to="/board" replace />

  return (
    <section aria-labelledby="auth-title">
      <h2 id="auth-title">{title}</h2>
      <form onSubmit={submitEmail}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          minLength={register ? 6 : undefined}
          autoComplete={register ? 'new-password' : 'current-password'}
          required
        />
        <button type="submit" disabled={busy}>{title}</button>
      </form>
      <button type="button" disabled={busy} onClick={() => runAuthAction(() => signInWithPopup(auth, new GoogleAuthProvider()))}>
        Continue with Google
      </button>
      {busy && <p role="status">Contacting Firebase Authentication…</p>}
      {error && <p role="alert">{error}</p>}
      <p>
        {register ? <Link to="/login">Already have an account? Sign in</Link> : <Link to="/register">Create an account</Link>}
      </p>
    </section>
  )
}
