import Predict from './pages/Predict'
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom'

import Layout from './components/Layout'
import Overview from './pages/Overview'
import Contribute from './pages/Contribute'
import Experiments from './pages/Experiments'
import Models from './pages/Models'
import Outcomes from './pages/Outcomes'
import Integrity from './pages/Integrity'
import Datasets from './pages/Datasets'
import './App.css'

function PendingPage({ title }: { title: string }) {
  return (
    <section className="panel">
      <div className="eyebrow">HOUSHBIN RESEARCH</div>
      <h1>{title}</h1>
      <p>This research module is under development.</p>
    </section>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/datasets" element={<Datasets />} />
          <Route path="/integrity" element={<Integrity />} />
          <Route path="/outcomes" element={<Outcomes />} />
          <Route path="/models" element={<Models />} />
          <Route path="/experiments" element={<Experiments />} />
          <Route path="/contribute" element={<Contribute />} />
          <Route path="*" element={<PendingPage title="Page not found" />} />
        <Route path="/predict" element={<Predict />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
