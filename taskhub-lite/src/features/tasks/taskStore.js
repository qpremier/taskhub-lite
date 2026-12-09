import {
  addDoc, collection, deleteDoc, doc, getDocsFromServer, serverTimestamp, updateDoc,
} from 'firebase/firestore'

export const statuses = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

export const priorities = ['low', 'medium', 'high']

export async function loadBoard(db) {
  const [tasks, users] = await Promise.all([
    getDocsFromServer(collection(db, 'tasks')),
    getDocsFromServer(collection(db, 'users')),
  ])

  return {
    tasks: tasks.docs.map(snapshot => ({ ...snapshot.data(), id: snapshot.id })),
    members: new Map(users.docs.map(snapshot => [
      snapshot.id, snapshot.data().displayName || snapshot.id,
    ])),
  }
}

export async function createTask(db, fields, uid) {
  const task = { ...fields, status: 'todo', createdBy: uid }
  const reference = await addDoc(collection(db, 'tasks'), {
    ...task, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
  return { ...task, id: reference.id }
}

export function updateTask(db, id, fields) {
  return updateDoc(doc(db, 'tasks', id), { ...fields, updatedAt: serverTimestamp() })
}

export function deleteTask(db, id) {
  return deleteDoc(doc(db, 'tasks', id))
}
