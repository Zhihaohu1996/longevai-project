import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from '../lib/apiClient'

/**
 * Real authentication state, replacing the prototype's
 * `localStorage['longevai-auth'] = 'true'`.
 *
 * The server owns the session (httpOnly cookies); this context just mirrors
 * "who am I" for the UI. On boot it asks GET /auth/me so a page refresh keeps
 * you logged in. `permissions` comes straight from the server RBAC matrix — the
 * UI uses it only to hide/disable controls; the API independently enforces it.
 */
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(true)

  const applySession = useCallback((data) => {
    setUser(data?.user ?? null)
    setPermissions(data?.permissions ?? [])
  }, [])

  useEffect(() => {
    let alive = true
    api
      .get('/auth/me')
      .then((d) => alive && applySession(d))
      .catch(() => alive && applySession(null)) // not logged in — expected
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [applySession])

  const login = useCallback(
    async (email, password) => {
      const data = await api.post('/auth/login', { email, password })
      applySession(data)
      return data
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Even if the network call fails, drop local state so the UI logs out.
    }
    applySession(null)
  }, [applySession])

  const has = useCallback((permission) => permissions.includes(permission), [permissions])

  const value = {
    user,
    permissions,
    loading,
    isAuthed: !!user,
    login,
    logout,
    has,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
