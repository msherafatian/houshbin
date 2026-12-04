import { useEffect, useState } from 'react'
import {
  Eye,
  Activity,
  CalendarDays,
  RefreshCw,
  Download,
  AlertTriangle,
  Microscope,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ErrorBar,
  Cell,
} from 'recharts'

import { api } from '../services/api'
import type { OutcomesResponse } from '../types'

const labels: Record<string, string> = {
  preoperative: 'Preoperative',
  '1_week': '1 week',
  '4_years': '4 years',
}

const colors: Record<string, string> = {
  preoperative: '#547888',
  '1_week': '#168a91',
  '4_years': '#23616e',
}

function formatNumber(
  value: number | null,
  digits = 3
) {
  return value === null
    ? 'Unavailable'
    : Number(value).toFixed(digits)
}

function signedNumber(value: number) {
  return `${value > 0 ? '+' : ''}${value.toFixed(3)}`
}

export default function Outcomes() {
  const [data, setData] =
    useState<OutcomesResponse | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [showVariability, setShowVariability] =
    useState(true)

  useEffect(() => {
    let active = true

    api.outcomes()
      .then(response => {
        if (!active) return
        setData(response)
        setError('')
      })
      .catch((err: unknown) => {
        if (!active) return

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve outcomes'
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
        Retrieving ophthalmic outcomes...
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="error-panel">
        <AlertTriangle size={30} />
        <h2>Outcomes explorer unavailable</h2>
        <p>{error}</p>
        <button onClick={reload}>Try again</button>
      </div>
    )
  }

  const measurements = data.measurements

  if (measurements.length === 0) {
    return (
      <section className="panel empty-state">
        <Eye size={30} />
        <h2>No outcome measurements available</h2>
        <button onClick={reload}>Refresh</button>
      </section>
    )
  }

  const pre = measurements.find(
    row => row.timepoint === 'preoperative'
  )

  const early = measurements.find(
    row => row.timepoint === '1_week'
  )

  const late = measurements.find(
    row => row.timepoint === '4_years'
  )

  const changeFromBaseline = pre && late
    ? Number(late.mean_se_d) - Number(pre.mean_se_d)
    : null

  const postoperativeChange = early && late
    ? Number(late.mean_se_d) - Number(early.mean_se_d)
    : null

  const chartData = measurements.map(row => ({
    timepoint: row.timepoint,
    name: labels[row.timepoint] || row.timepoint,
    mean: Number(row.mean_se_d),
    sd: row.sd_se_d === null
      ? undefined
      : Number(row.sd_se_d),
  }))

  function exportOutcomes() {
    const rows = [
      [
        'Timepoint',
        'Observation count',
        'Mean SE (D)',
        'Standard deviation (D)',
        'Minimum SE (D)',
        'Maximum SE (D)',
      ],
      ...measurements.map(row => [
        labels[row.timepoint] || row.timepoint,
        row.observation_count,
        row.mean_se_d,
        row.sd_se_d ?? '',
        row.min_se_d,
        row.max_se_d,
      ]),
    ]

    const csv = rows.map(row =>
      row.map(value => {
        let text = String(value)

        if (
          typeof value === 'string' &&
          /^[=+\-@\t\r\n]/.test(text) &&
          !/^-?\d+(\.\d+)?$/.test(text)
        ) {
          text = "'" + text
        }

        return '"' + text.replace(/"/g, '""') + '"'
      }).join(',')
    ).join('\r\n')

    const blob = new Blob(
      ['\uFEFF', csv],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'houshbin-smile-outcomes-summary.csv'

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">HOUSHBIN VISION</div>

          <h1>Refractive outcomes</h1>

          <p>
            Explore observed ophthalmic measurements
            and longitudinal refractive outcomes.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={reload}
        >
          <RefreshCw size={16} />
          Refresh outcomes
        </button>
      </section>

      <div className="cohort-banner">
        <Eye size={23} />

        <div>
          <strong>{data.procedure} research cohort</strong>

          <span>
            Observed measurements · Spherical equivalent
            in diopters
          </span>
        </div>

        <span className="cohort-count">
          {pre?.observation_count ?? 0}
          {' '}baseline observations
        </span>
      </div>

      <section className="stats-grid catalogue-stats">
        {measurements.map((row, index) => {
          const Icon = index === 0
            ? Eye
            : index === 1
              ? Activity
              : CalendarDays

          return (
            <article
              className="stat-card"
              key={row.timepoint}
            >
              <div className="stat-icon">
                <Icon size={22} />
              </div>

              <strong>
                {formatNumber(row.mean_se_d, 2)} D
              </strong>

              <span>
                {labels[row.timepoint] || row.timepoint}
              </span>

              <span>
                {row.observation_count} observations
              </span>
            </article>
          )
        })}
      </section>

      <section className="panel outcomes-panel">
        <div className="chart-heading">
          <div>
            <h2>Observed refractive outcomes</h2>

            <p>
              Mean calculated spherical equivalent
              at recorded follow-up timepoints.
            </p>
          </div>

          <label className="chart-toggle">
            <input
              type="checkbox"
              checked={showVariability}
              onChange={event =>
                setShowVariability(event.target.checked)
              }
            />
            Show standard deviation
          </label>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 20, bottom: 15 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis
              dataKey="name"
              fontSize={12}
            />

            <YAxis
              fontSize={12}
              domain={['auto', 'auto']}
              label={{
                value: 'Spherical equivalent (D)',
                angle: -90,
                position: 'insideLeft',
              }}
            />

            <Tooltip />

            <ReferenceLine
              y={0}
              stroke="#687e89"
              strokeDasharray="4 4"
            />

            <Bar
              dataKey="mean"
              name="Mean SE (D)"
              maxBarSize={85}
            >
              {chartData.map(row => (
                <Cell
                  key={row.timepoint}
                  fill={
                    colors[row.timepoint] ?? '#168a91'
                  }
                />
              ))}

              {showVariability &&
                chartData.every(
                  row => row.sd !== undefined
                ) && (
                <ErrorBar
                  dataKey="sd"
                  width={8}
                  strokeWidth={1.5}
                  stroke="#18333f"
                />
              )}
            </Bar>
          </BarChart>
        </ResponsiveContainer>

        <div className="panel-note">
          Error bars represent plus or minus one sample
          standard deviation where available, not
          confidence intervals or prediction uncertainty.
          Timepoints are categorical and are not
          displayed on a proportional time scale.
        </div>
      </section>

      <section className="outcome-change-grid">
        <article className="panel change-card">
          <span>Preoperative to 4 years</span>

          <strong>
            {changeFromBaseline === null
              ? 'Unavailable'
              : `${signedNumber(changeFromBaseline)} D`}
          </strong>

          <p>Difference between cohort means</p>
        </article>

        <article className="panel change-card">
          <span>1 week to 4 years</span>

          <strong>
            {postoperativeChange === null
              ? 'Unavailable'
              : `${signedNumber(postoperativeChange)} D`}
          </strong>

          <p>Difference between postoperative means</p>
        </article>
      </section>

      <section className="panel outcomes-panel">
        <div className="chart-heading">
          <div>
            <h2>Descriptive statistics</h2>

            <p>
              Aggregate measurements by follow-up
              timepoint.
            </p>
          </div>

          <button
            className="refresh-button"
            onClick={exportOutcomes}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>

        <div className="table-scroll">
          <table className="research-table">
            <thead>
              <tr>
                <th>Timepoint</th>
                <th>Observations</th>
                <th>Mean (D)</th>
                <th>SD (D)</th>
                <th>Minimum (D)</th>
                <th>Maximum (D)</th>
              </tr>
            </thead>

            <tbody>
              {measurements.map(row => (
                <tr key={row.timepoint}>
                  <td>
                    <strong>
                      {labels[row.timepoint] ||
                        row.timepoint}
                    </strong>
                  </td>

                  <td>{row.observation_count}</td>

                  <td className="numeric-cell">
                    {formatNumber(row.mean_se_d)}
                  </td>

                  <td>
                    {formatNumber(row.sd_se_d)}
                  </td>

                  <td>
                    {formatNumber(row.min_se_d)}
                  </td>

                  <td>
                    {formatNumber(row.max_se_d)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel outcomes-panel">
        <h2>Scientific interpretation</h2>

        <div className="interpretation-grid">
          <div>
            <Eye size={24} color="#168a91" />
            <h3>Spherical equivalent</h3>

            <p>
              Spherical equivalent combines spherical
              and cylindrical refractive measurements
              into a single value.
            </p>

            <div className="formula">
              SE = Sphere + Cylinder / 2
            </div>
          </div>

          <div>
            <Activity size={24} color="#168a91" />
            <h3>Longitudinal outcomes</h3>

            <p>
              Differences between follow-up means
              describe aggregate refractive changes.
              They do not establish individual
              regression rates or causal effects.
            </p>
          </div>

          <div>
            <Microscope size={24} color="#168a91" />
            <h3>Research limitations</h3>

            <p>
              The current cohort contains flagged
              research observations. Patient
              independence and clinical validity
              have not been established.
            </p>
          </div>
        </div>
      </section>

      <div className="scientific-notice">
        <AlertTriangle size={24} />

        <div>
          <strong>Observational research only</strong>

          <p>
            These results are descriptive statistics,
            not individualized predictions or evidence
            of treatment effectiveness. No visual
            acuity outcomes are inferred from
            spherical equivalent measurements.
          </p>
        </div>
      </div>
    </>
  )
}
