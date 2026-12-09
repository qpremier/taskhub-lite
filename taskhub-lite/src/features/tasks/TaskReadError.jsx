export default function TaskReadError({ error, children, onRetry }) {
  const indexUrl = error.code === 'failed-precondition'
    ? error.message?.match(/https:\/\/console\.firebase\.google\.com\/[^\s)]+/)?.[0]
    : null

  return (
    <div role="alert">
      <p>
        {children} {error.code ? `(${error.code}).` : 'Please try again.'}
        {indexUrl && <> <a href={indexUrl} target="_blank" rel="noreferrer">Open the required index in Firebase</a>. Retry when it is ready.</>}
      </p>
      <button type="button" className="secondary-button" onClick={onRetry}>Retry</button>
    </div>
  )
}
