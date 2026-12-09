import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { AuthContext } from './useAuth.js'

export default function AuthProvider({ client, children }) {
  const { auth, db } = client
  const [session, setSession] = useState({ user: null, status: 'loading-auth' })

  useEffect(() => {
    let stopMembership = () => {}
    const stopAuth = onAuthStateChanged(auth, (user) => {
      stopMembership()
      stopMembership = () => {}

      if (!user) {
        setSession({ user: null, status: 'signed-out' })
        return
      }

      setSession({ user, status: 'loading-membership' })
      stopMembership = onSnapshot(
        doc(db, 'users', user.uid),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (snapshot.metadata.fromCache) {
            setSession({ user, status: 'loading-membership' })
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
  }, [auth, db])

  return <AuthContext.Provider value={{ auth, ...session }}>{children}</AuthContext.Provider>
}
