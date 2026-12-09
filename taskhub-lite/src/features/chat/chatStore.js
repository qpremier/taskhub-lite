import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'

export const messageLimit = 30
export const maxMessageLength = 1000

export function watchMessages(db, onMessages, onError) {
  const latest = query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(messageLimit))
  return onSnapshot(latest, { includeMetadataChanges: true }, snapshot => {
    const messages = snapshot.docs.map(document => ({
      ...document.data(),
      id: document.id,
      pending: document.metadata.hasPendingWrites,
    }))
    onMessages({ messages: messages.reverse(), fromCache: snapshot.metadata.fromCache })
  }, onError)
}

export function sendMessage(db, uid, text) {
  return addDoc(collection(db, 'messages'), {
    text,
    senderId: uid,
    createdAt: serverTimestamp(),
  })
}
