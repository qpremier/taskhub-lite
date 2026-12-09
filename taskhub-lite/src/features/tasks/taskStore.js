import {
  addDoc, collection, deleteDoc, doc, documentId, getDocsFromServer, limit,
  onSnapshot, orderBy, query, serverTimestamp, startAfter, updateDoc, where,
} from 'firebase/firestore'

export const statuses = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

export const priorities = ['low', 'medium', 'high']

export const liveTaskLimit = 50
export const taskPageSize = 10

function taskQuery(db, { status, priority }, pageSize, cursor) {
  const constraints = []
  if (status) constraints.push(where('status', '==', status))
  if (priority) constraints.push(where('priority', '==', priority))
  constraints.push(orderBy('updatedAt', 'desc'), orderBy(documentId(), 'desc'))
  if (cursor) constraints.push(startAfter(cursor))
  constraints.push(limit(pageSize))
  return query(collection(db, 'tasks'), ...constraints)
}

function readTasks(snapshot) {
  return snapshot.docs.map(document => ({ ...document.data(), id: document.id }))
}

export function watchTasks(db, filters, onTasks, onError) {
  return onSnapshot(taskQuery(db, filters, liveTaskLimit), { includeMetadataChanges: true }, snapshot => {
    onTasks({ tasks: readTasks(snapshot), fromCache: snapshot.metadata.fromCache })
  }, onError)
}

export async function loadTaskPage(db, filters, cursor) {
  const snapshot = await getDocsFromServer(taskQuery(db, filters, taskPageSize, cursor))
  return { tasks: readTasks(snapshot), last: snapshot.docs.at(-1) }
}

export async function loadMembers(db) {
  const users = await getDocsFromServer(collection(db, 'users'))
  return new Map(users.docs.map(snapshot => [snapshot.id, snapshot.data().displayName || snapshot.id]))
}

export async function createTask(db, fields, uid) {
  const task = { ...fields, status: 'todo', createdBy: uid }
  return addDoc(collection(db, 'tasks'), {
    ...task, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
}

export function updateTask(db, id, fields) {
  return updateDoc(doc(db, 'tasks', id), { ...fields, updatedAt: serverTimestamp() })
}

export function deleteTask(db, id) {
  return deleteDoc(doc(db, 'tasks', id))
}
