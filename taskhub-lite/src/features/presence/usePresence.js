import { createContext, useContext } from 'react'

export const PresenceContext = createContext(null)

export function usePresence() {
  return useContext(PresenceContext)
}
