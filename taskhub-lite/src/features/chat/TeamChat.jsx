import { useEffect, useRef, useState } from 'react'
import { loadMembers } from '../../lib/members.js'
import MemberPresence from '../presence/MemberPresence.jsx'
import { maxMessageLength, messageLimit, sendMessage, watchMessages } from './chatStore.js'

const timestampFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function MessageTime({ message }) {
  if (message.pending) return <span>Sending…</span>

  const date = message.createdAt?.toDate?.()
  return date ? <time dateTime={date.toISOString()}>{timestampFormat.format(date)}</time> : null
}

export default function TeamChat({ db, uid, displayName }) {
  const [feed, setFeed] = useState(null)
  const [members, setMembers] = useState(null)
  const [directoryError, setDirectoryError] = useState(false)
  const [readError, setReadError] = useState(null)
  const [retry, setRetry] = useState(0)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const history = useRef(null)
  const atBottom = useRef(true)
  const messages = feed?.messages

  useEffect(() => {
    let active = true
    loadMembers(db).then(
      directory => { if (active) setMembers(directory) },
      () => { if (active) setDirectoryError(true) },
    )
    const unsubscribe = watchMessages(db, setFeed, error => {
      setFeed(null)
      setReadError(error)
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [db, retry])

  useEffect(() => {
    if (atBottom.current && history.current) history.current.scrollTop = history.current.scrollHeight
  }, [messages])

  async function handleSend(event) {
    event.preventDefault()
    const text = draft.trim()
    if (sending || readError || !feed) return
    if (!text || text.length > maxMessageLength) {
      setSendError(`Enter a message of 1–${maxMessageLength} characters.`)
      return
    }

    atBottom.current = true
    setSending(true)
    setSendError('')
    try {
      await sendMessage(db, uid, text)
      setDraft('')
    } catch (error) {
      setSendError(error.code === 'permission-denied'
        ? 'Firestore denied this message. Check your workspace access and try again.'
        : 'Could not send the message. Try again when you are connected.')
    } finally {
      setSending(false)
    }
  }

  function reconnect() {
    setReadError(null)
    setDirectoryError(false)
    setRetry(version => version + 1)
  }

  return (
    <div className="team-chat">
      <MemberPresence members={members} />
      {readError && (
        <div role="alert">
          <p>Could not load chat{readError.code ? ` (${readError.code})` : ''}.</p>
          <button type="button" className="secondary-button" onClick={reconnect}>Retry</button>
        </div>
      )}
      {directoryError && !readError && (
        <p role="status">
          Could not load member names. <button type="button" className="secondary-button" onClick={reconnect}>Retry chat</button>
        </p>
      )}
      {!feed && !readError && <p role="status">Connecting to chat…</p>}
      {feed?.fromCache && <p role="status">Waiting for Firestore. Showing cached messages.</p>}
      {messages?.length === messageLimit && <p className="chat-history-note">Showing the latest {messageLimit} messages.</p>}
      <div className="chat-history" role="log" aria-label="Team messages" tabIndex={0} ref={history}
        onScroll={event => {
          const box = event.currentTarget
          atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 40
        }}>
        {messages?.length === 0 && !feed.fromCache && <p className="chat-history-note">No messages yet.</p>}
        {!!messages?.length && (
          <ol className="chat-messages">
            {messages.map(message => {
              const own = message.senderId === uid
              const sender = own ? (displayName || 'You') : (members?.get(message.senderId) || 'Workspace member')
              return (
                <li className={own ? 'chat-message chat-message-own' : 'chat-message'} key={message.id}>
                  <div className="chat-message-header">
                    <strong>{sender}</strong>
                    <MessageTime message={message} />
                  </div>
                  <p>{message.text}</p>
                </li>
              )
            })}
          </ol>
        )}
      </div>
      <form className="chat-compose" onSubmit={handleSend}>
        <label htmlFor="chat-message">Message</label>
        <textarea id="chat-message" rows={3} maxLength={maxMessageLength} required readOnly={sending}
          value={draft} onChange={event => { setDraft(event.target.value); setSendError('') }} />
        {sendError && <p role="alert">{sendError}</p>}
        <button type="submit" disabled={sending || !!readError || !feed}>
          {sending ? 'Sending…' : 'Send message'}
        </button>
      </form>
    </div>
  )
}
