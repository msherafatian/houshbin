import { useEffect, useState } from 'react'
import {
  Database,
  Microscope,
  ShieldAlert,
  Brain,
  FlaskConical,
  Activity,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'

import { api } from '../services/api'
import type {
  OverviewResponse,
  IntegrityResponse,
  ModelsResponse,
  OutcomesResponse,
} from '../types'

interface DashboardData {
  overview: OverviewResponse
  integrity: IntegrityResponse
  models: ModelsResponse
  outcomes: OutcomesResponse
}

const statusColors: Record<string, string> = {
  accepted: '#15998c',
  flagged: '#d9a441',
  quarantined: '#cf716c',
}

const timepointLabels: Record<string, string> = {
  preoperative: 'Preoperative',
  '1_week': '1 week',
  '4_years': '4 years',
}

export default function Overview() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([
      api.overview(),
      api.integrity(),
      api.models(),
      api.outcomes(),
    ])
      .then(([overview, integrity, models, outcomes]) => {
        if (!active) return

        setData({ overview, integrity, models, outcomes })
        setError('')
      })
      .catch((err: unknown) => {
        if (!active) return

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve research data'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [refresh])

  function reload() {
    setLoading(true)
    setError('')
    setRefresh(value => value + 1)
  }

  if (loading) {
    return (
      <div className="loading-panel">
        <RefreshCw className="spinner" size={28} />
        Retrieving scientific data...
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="error-panel">
        <AlertTriangle size={30} />
        <h2>Database connection unavailable</h2>
        <p>{error}</p>
        <button onClick={reload}>Try again</button>
      </div>
    )
  }

  const stats = data.overview.statistics

  const cards = [
    {
      label: 'Imported records',
      value: stats.raw_records,
      icon: Database,
    },
    {
      label: 'Research observations',
      value: stats.research_observations,
      icon: Microscope,
    },
    {
      label: 'Integrity issues',
      value: stats.quality_issues,
      icon: ShieldAlert,
    },
    {
      label: 'AI configurations',
      value: stats.model_configurations,
      icon: Brain,
    },
    {
      label: 'Scientific experiments',
      value: stats.experiments,
      icon: FlaskConical,
    },
    {
      label: 'Stored fold results',
      value: stats.fold_results,
      icon: Activity,
    },
  ]

  const assessments = data.integrity.assessments.map(row => ({
    name: row.status,
    value: row.record_count,
  }))

  const modelChart = data.models.models
    .filter(row => row.mae !== null)
    .slice(0, 6)
    .map(row => ({
      name: `${row.algorithm} (${row.feature_set})`,
      mae: row.mae,
    }))

  const outcomeChart = data.outcomes.measurements.map(row => ({
    name: timepointLabels[row.timepoint] || row.timepoint,
    se: Number(row.mean_se_d),
  }))

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">RESEARCH INTELLIGENCE</div>
          <h1>Research overview</h1>
          <p>
            Scientific data, integrity and predictive
            intelligence in one integrated platform.
          </p>
        </div>

        <button className="refresh-button" onClick={reload}>
          <RefreshCw size={16} />
          Refresh data
        </button>
      </section>

      <div className="connection-status">
        <span className="status-dot" />
        Live research data connected
      </div>

      <section className="stats-grid">
        {cards.map(({ label, value, icon: Icon }) => (
          <article className="stat-card" key={label}>
            <div className="stat-icon">
              <Icon size={22} />
            </div>
            <strong>{value.toLocaleString()}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>

      <section className="chart-grid">
        <article className="panel">
          <h2>Data integrity</h2>
          <p>Research record assessment</p>

          <div className="chart-area">
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie
                  data={assessments}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={91}
                  paddingAngle={3}
                >
                  {assessments.map(item => (
                    <Cell
                      key={item.name}
                      fill={statusColors[item.name] || '#94a3b8'}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-legend">
            {['accepted', 'flagged', 'quarantined'].map(status => (
              <div key={status}>
                <span
                  className="legend-dot"
                  style={{ background: statusColors[status] }}
                />
                {status}
                <strong>
                  {assessments.find(row => row.name === status)?.value ?? 0}
                </strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <h2>Refractive outcomes</h2>
          <p>Observed mean spherical equivalent (D)</p>

          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={outcomeChart}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="se" name="Mean SE (D)" fill="#168a91" />
            </BarChart>
          </ResponsiveContainer>

          <div className="panel-note">
            Observed SMILE cohort measurements,
            not predicted outcomes.
          </div>
        </article>
      </section>

      <article className="panel model-panel">
        <h2>AI laboratory</h2>
        <p>Six lowest observed mean absolute errors (D)</p>

        <ResponsiveContainer width="100%" height={330}>
          <BarChart
            data={modelChart}
            layout="vertical"
            margin={{ left: 15, right: 25 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" fontSize={12} />
            <YAxis
              type="category"
              dataKey="name"
              width={150}
              fontSize={11}
            />
            <Tooltip />
            <Bar
              dataKey="mae"
              name="MAE (D)"
              fill="#168a91"
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>

        <div className="panel-note">
          Exploratory cross-validation results.
          Patient independence and clinical predictive
          validity have not been established.
        </div>
      </article>

      <div className="scientific-notice">
        <ShieldAlert size={24} />
        <div>
          <strong>Scientific integrity notice</strong>
          <p>
            HOUSHBIN preserves data-quality findings and
            experimental limitations. These results must
            not be used for clinical decision-making.
          </p>
        </div>
      </div>
    </>
  )
}
