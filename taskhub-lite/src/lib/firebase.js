import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getDatabase } from 'firebase/database'
import { getFirestore } from 'firebase/firestore'

const env = import.meta.env
const requiredConfig = {
  VITE_FIREBASE_API_KEY: env.VITE_FIREBASE_API_KEY?.trim(),
  VITE_FIREBASE_AUTH_DOMAIN: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  VITE_FIREBASE_PROJECT_ID: env.VITE_FIREBASE_PROJECT_ID?.trim(),
  VITE_FIREBASE_APP_ID: env.VITE_FIREBASE_APP_ID?.trim(),
}

const missing = Object.entries(requiredConfig)
  .filter(([, value]) => !value)
  .map(([name]) => name)

if (missing.length > 0) {
  throw new Error(`Missing Firebase settings in .env.local (${missing.join(', ')}).`)
}

export const app = initializeApp({
  apiKey: requiredConfig.VITE_FIREBASE_API_KEY,
  authDomain: requiredConfig.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: requiredConfig.VITE_FIREBASE_PROJECT_ID,
  appId: requiredConfig.VITE_FIREBASE_APP_ID,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL?.trim() || undefined,
})

export const auth = getAuth(app)
export const db = getFirestore(app)
export const rtdb = app.options.databaseURL ? getDatabase(app) : null
