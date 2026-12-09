import { useEffect, useRef, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { AuthContext } from './useAuth.js'

export default function AuthProvider({ client, children }) {
  const { auth, db } = client
  const allowCachedPreview = import.meta.env.DEV && client.firestoreLab?.persistent
  const [session, setSession] = useState({ user: null, status: 'loading-auth' })
  const membershipSource = useRef(null)

  useEffect(() => {
    const sameSource = membershipSource.current?.auth === auth && membershipSource.current?.db === db
    membershipSource.current = { auth, db }
    let stopMembership = () => {}
    let watchedUid
    const stopAuth = onAuthStateChanged(auth, (user) => {
      const uid = user?.uid ?? null
      // The same signed-in account can keep its membership listener and approval.
      if (uid === watchedUid) return
      watchedUid = uid
      stopMembership()
      stopMembership = () => {}

      if (!user) {
        setSession({ user: null, status: 'signed-out' })
        return
      }

      setSession(previous => sameSource && previous.user?.uid === uid && previous.status === 'approved'
        ? { ...previous, user }
        : { user, status: 'loading-membership' })
      stopMembership = onSnapshot(
        doc(db, 'users', user.uid),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
            setSession(previous => {
              if (previous.user !== user || previous.status !== 'loading-membership') return previous
              if (!allowCachedPreview || snapshot.metadata.hasPendingWrites || !snapshot.exists()) return previous
              const profile = snapshot.data()
              return profile.role === 'admin' || profile.role === 'member'
                ? { user, status: 'cached-preview', profile }
                : previous
            })
            return
          }

          if (!snapshot.exists()) {
            setSession({ user, status: 'pending' })
            return
          }

          const profile = snapshot.data()
          if (profile.role === 'admin' || profile.role === 'member') {
            setSession({ user, status: 'approved', profile })
          } else {
            setSession({ user, status: 'membership-error', errorCode: 'invalid-profile' })
          }
        },
        (error) => setSession({ user, status: 'membership-error', errorCode: error.code }),
      )
    })

    return () => {
      stopAuth()
      stopMembership()
    }
  }, [auth, db, allowCachedPreview])

  return <AuthContext.Provider value={{ auth, ...session }}>{children}</AuthContext.Provider>
}
