import { collection, getDocs, getDocsFromServer } from 'firebase/firestore'

export async function loadMembers(db, { allowCache = false } = {}) {
  const read = allowCache ? getDocs : getDocsFromServer
  const users = await read(collection(db, 'users'))
  return new Map(users.docs.map(snapshot => [snapshot.id, snapshot.data().displayName || snapshot.id]))
}
