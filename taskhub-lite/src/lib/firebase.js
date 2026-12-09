import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getDatabase } from 'firebase/database'
import { disableNetwork, initializeFirestore, memoryLocalCache, persistentLocalCache, persistentSingleTabManager } from 'firebase/firestore'
import { readLabSettings } from '../features/offline/firestoreLabSettings.js'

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
export const firestoreLab = readLabSettings()
export const db = initializeFirestore(app, {
  localCache: import.meta.env.DEV && firestoreLab.persistent
    ? persistentLocalCache({ tabManager: persistentSingleTabManager() })
    : memoryLocalCache(),
})
export const firestoreReady = import.meta.env.DEV && firestoreLab.offline ? disableNetwork(db) : Promise.resolve()
export const rtdb = app.options.databaseURL ? getDatabase(app) : null
