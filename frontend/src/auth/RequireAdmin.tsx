import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function RequireAdmin({
  children,
}: {
  children: ReactNode
}) {
  const { user, loading, isAdmin } = useAuth()

  if (loading) {
    return (
      <div className="module-loading" role="status">
        Verifying research access...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!isAdmin) {
    return (
      <section className="panel">
        <h1>Access restricted</h1>
        <p>Administrator authorization is required.</p>
      </section>
    )
  }

  return <>{children}</>
}
