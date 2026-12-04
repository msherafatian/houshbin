import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import type { ReactNode } from 'react'

interface User {
  user_id: string
  email: string
  display_name: string
  email_verified: boolean
  roles: string[]
  expires_at: string
}

interface AuthState {
  user: User | null
  loading: boolean
  isAdmin: boolean
  login: (
    email: string,
    password: string
  ) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        const response = await fetch('/api/v1/auth/me', {
          credentials: 'same-origin',
          cache: 'no-store',
        })

        if (response.ok) {
          const data = await response.json()

          if (active) {
            setUser(data.user)
          }
        }
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    void restoreSession()

    return () => {
      active = false
    }
  }, [])

  async function login(
    email: string,
    password: string
  ) {
    const response = await fetch('/api/v1/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })

    if (response.status === 429) {
      throw new Error(
        'Too many login attempts. Please try again later.'
      )
    }

    if (response.status === 401) {
      throw new Error('Invalid email or password.')
    }

    if (!response.ok) {
      throw new Error('Unable to sign in.')
    }

    const data = await response.json()
    setUser(data.user)
  }

  async function logout() {
    const response = await fetch('/api/v1/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
    })

    if (!response.ok) {
      throw new Error('Unable to sign out. Please retry.')
    }

    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.roles.includes('admin') ?? false,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth requires AuthProvider'
    )
  }

  return context
}
