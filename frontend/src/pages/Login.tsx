import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, ShieldCheck, LockKeyhole } from 'lucide-react'

import { useAuth } from '../auth/AuthContext'

export default function Login() {
  const { login, user, logout } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      await login(email, password)
      setPassword('')
      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    setError('')
    setBusy(true)

    try {
      await logout()
      navigate('/', { replace: true })
    } catch {
      setError('Unable to sign out. Please retry.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <Eye size={38} />
          <h1>HOUSHBIN</h1>
          <p>Where vision meets intelligence</p>
        </div>

        <div className="auth-heading">
          <ShieldCheck size={24} />
          <h2>
            {user ? 'Your account' : 'Research access'}
          </h2>
        </div>

        {user ? (
          <div className="auth-account">
            <strong>{user.display_name}</strong>
            <p>{user.email}</p>
            <p>Role: {user.roles.join(', ')}</p>

            <button
              className="auth-submit"
              onClick={signOut}
              disabled={busy}
            >
              Sign out
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="auth-description">
              Sign in to access restricted
              experimental research tools.
            </p>

            <label htmlFor="auth-email">
              Email address
            </label>

            <input
              id="auth-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              maxLength={254}
            />

            <label htmlFor="auth-password">
              Password
            </label>

            <input
              id="auth-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              maxLength={128}
            />

            <button
              className="auth-submit"
              type="submit"
              disabled={busy}
            >
              <LockKeyhole size={17} />
              {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <div className="auth-footer">
          Authorized research access only.
          Not intended for clinical use.
        </div>
      </section>
    </div>
  )
}
