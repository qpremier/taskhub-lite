import { collection, getDocsFromServer } from 'firebase/firestore'

export async function loadMembers(db) {
  const users = await getDocsFromServer(collection(db, 'users'))
  return new Map(users.docs.map(snapshot => [snapshot.id, snapshot.data().displayName || snapshot.id]))
}
