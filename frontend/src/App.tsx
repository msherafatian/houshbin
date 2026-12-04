import { AuthProvider } from './auth/AuthContext'
import RequireAdmin from './auth/RequireAdmin'
import Login from './pages/Login'
import { lazy, Suspense } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom'

import Layout from './components/Layout'
import './App.css'

const Overview = lazy(() => import('./pages/Overview'))
const Datasets = lazy(() => import('./pages/Datasets'))
const Integrity = lazy(() => import('./pages/Integrity'))
const Outcomes = lazy(() => import('./pages/Outcomes'))
const Models = lazy(() => import('./pages/Models'))
const Experiments = lazy(() => import('./pages/Experiments'))
const Contribute = lazy(() => import('./pages/Contribute'))
const Predict = lazy(() => import('./pages/Predict'))

function ModuleLoading() {
  return (
    <div className="module-loading" role="status">
      <div className="module-spinner" />
      <h2>Loading research module</h2>
      <p>Preparing your HOUSHBIN workspace...</p>
    </div>
  )
}

function NotFound() {
  return (
    <section className="panel">
      <p className="eyebrow">HOUSHBIN</p>
      <h1>Page not found</h1>
      <p>The requested research module does not exist.</p>
      <a href="/">Return to overview</a>
    </section>
  )
}

export default function App() {
  return (
    <BrowserRouter><AuthProvider>
      <Layout>
        <Suspense fallback={<ModuleLoading />}>
          <Routes>
<Route path="/login" element={<Login />} />
            <Route path="/" element={<Overview />} />
            <Route path="/datasets" element={<Datasets />} />
            <Route path="/integrity" element={<Integrity />} />
            <Route path="/outcomes" element={<Outcomes />} />
            <Route path="/models" element={<Models />} />
            <Route path="/experiments" element={<Experiments />} />
            <Route path="/contribute" element={<RequireAdmin><Contribute /></RequireAdmin>} />
            <Route path="/predict" element={<RequireAdmin><Predict /></RequireAdmin>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </AuthProvider></BrowserRouter>
  )
}
