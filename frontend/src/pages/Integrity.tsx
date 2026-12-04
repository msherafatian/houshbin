import { useEffect, useState } from 'react'
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  AlertTriangle,
  RefreshCw,
  Download,
  Search,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts'

import { api } from '../services/api'
import type { IntegrityResponse } from '../types'

const severityColors: Record<string, string> = {
  critical: '#a13e43',
  error: '#cf716c',
  warning: '#d9a441',
  info: '#168a91',
}

const explanations: Record<string, string> = {
  DQ001:
    'Identical imported records may inflate sample size and introduce data leakage. Original records are preserved for investigation.',

  DQ002:
    'Patient identifiers are unavailable. Independence between observations and patient-level cross-validation cannot be verified.',

  DQ003:
    'Reported preoperative spherical equivalent differs from sphere plus half the cylinder beyond the configured tolerance.',

  DQ004:
    'A postoperative refractive axis falls outside the expected range of 0 to 180 degrees.',

  DQ005:
    'Reported postoperative spherical equivalent is inconsistent with the corresponding sphere and cylinder measurements.',

  DQ006:
    'The dataset-specific validation rule flags LASEK records because of suspected column misalignment. These records require clarification before use.',
}

function csvCell(value: unknown) {
  let text = String(value ?? '')

  if (/^[=+\-@\t\r\n]/.test(text)) {
    text = "'" + text
  }

  return '"' + text.replace(/"/g, '""') + '"'
}

export default function Integrity() {
  const [data, setData] =
    useState<IntegrityResponse | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [severity, setSeverity] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true

    api.integrity()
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
            : 'Unable to retrieve integrity findings'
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
        Retrieving validation findings...
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="error-panel">
        <AlertTriangle size={30} />
        <h2>Integrity laboratory unavailable</h2>
        <p>{error}</p>
        <button onClick={reload}>Try again</button>
      </div>
    )
  }

  const counts = Object.fromEntries(
    data.assessments.map(row => [
      row.status,
      Number(row.record_count),
    ])
  )

  const accepted = counts.accepted ?? 0
  const flagged = counts.flagged ?? 0
  const quarantined = counts.quarantined ?? 0

  const totalRecords = accepted + flagged + quarantined

  const totalIssues = data.issues.reduce(
    (sum, row) => sum + Number(row.issue_count),
    0
  )

  const cards = [
    {
      label: 'Accepted assessments',
      value: accepted,
      color: '#15998c',
      icon: ShieldCheck,
    },
    {
      label: 'Flagged assessments',
      value: flagged,
      color: '#d9a441',
      icon: ShieldAlert,
    },
    {
      label: 'Quarantined assessments',
      value: quarantined,
      color: '#cf716c',
      icon: ShieldX,
    },
  ]

  const severityChart = [
    'critical',
    'error',
    'warning',
    'info',
  ].map(level => ({
    name: level,
    value: data.issues
      .filter(row => row.severity === level)
      .reduce(
        (sum, row) => sum + Number(row.issue_count),
        0
      ),
  }))

  const ruleChart = [...data.issues]
    .sort(
      (a, b) =>
        Number(b.issue_count) - Number(a.issue_count)
    )
    .map(row => ({
      name: row.rule_code,
      rule: row.rule_name,
      count: Number(row.issue_count),
      severity: row.severity,
    }))

  const filtered = data.issues.filter(row => {
    const matchesSeverity =
      severity === 'all' || row.severity === severity

    const matchesSearch = [
      row.rule_code,
      row.rule_name,
      explanations[row.rule_code] ?? '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())

    return matchesSeverity && matchesSearch
  })

  function exportReport() {
    const rows = [
      [
        'Rule code',
        'Validation rule',
        'Severity',
        'Issue count',
        'Explanation',
      ],
      ...filtered.map(row => [
        row.rule_code,
        row.rule_name,
        row.severity,
        row.issue_count,
        explanations[row.rule_code] ?? '',
      ]),
    ]

    const csv = rows
      .map(row => row.map(csvCell).join(','))
      .join('\r\n')

    const blob = new Blob(
      ['\uFEFF', csv],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'houshbin-integrity-summary.csv'

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            HOUSHBIN INTEGRITY
          </div>

          <h1>Data integrity laboratory</h1>

          <p>
            Scientific validation, data quality and
            transparent assessment of research records.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={reload}
        >
          <RefreshCw size={16} />
          Refresh findings
        </button>
      </section>

      <section className="stats-grid catalogue-stats">
        {cards.map(
          ({ label, value, color, icon: Icon }) => (
            <article className="stat-card" key={label}>
              <div
                className="stat-icon"
                style={{ color }}
              >
                <Icon size={22} />
              </div>

              <strong style={{ color }}>
                {value.toLocaleString()}
              </strong>

              <span>{label}</span>

              <span>
                {totalRecords
                  ? (100 * value / totalRecords).toFixed(1)
                  : '0.0'}%
              </span>
            </article>
          )
        )}
      </section>

      <section className="integrity-summary">
        <div>
          <strong>{totalRecords}</strong>
          <span>Record assessments</span>
        </div>

        <div>
          <strong>{totalIssues}</strong>
          <span>Documented issues</span>
        </div>

        <div>
          <strong>{data.issues.length}</strong>
          <span>Rules with findings</span>
        </div>
      </section>

      <section className="chart-grid">
        <article className="panel">
          <h2>Validation findings</h2>
          <p>Documented issues by validation rule</p>

          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={ruleChart}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} allowDecimals={false} />
              <Tooltip />

              <Bar
                dataKey="count"
                name="Issues"
                radius={[4, 4, 0, 0]}
              >
                {ruleChart.map(row => (
                  <Cell
                    key={row.name}
                    fill={
                      severityColors[row.severity] ??
                      '#94a3b8'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div className="panel-note">
            Multiple issues may affect one record.
          </div>
        </article>

        <article className="panel">
          <h2>Issue severity</h2>
          <p>Distribution of validation findings</p>

          <ResponsiveContainer width="100%" height={190}>
            <PieChart>
              <Pie
                data={severityChart.filter(
                  row => row.value > 0
                )}
                dataKey="value"
                nameKey="name"
                innerRadius={52}
                outerRadius={80}
                paddingAngle={2}
              >
                {severityChart
                  .filter(row => row.value > 0)
                  .map(row => (
                    <Cell
                      key={row.name}
                      fill={severityColors[row.name]}
                    />
                  ))}
              </Pie>

              <Tooltip />
            </PieChart>
          </ResponsiveContainer>

          <div className="chart-legend">
            {severityChart.map(row => (
              <div key={row.name}>
                <span
                  className="legend-dot"
                  style={{
                    background: severityColors[row.name],
                  }}
                />

                {row.name}

                <strong>{row.value}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="panel">
        <h2>Validation findings explorer</h2>

        <p>
          Search and filter documented scientific
          data-quality issues.
        </p>

        <div className="integrity-toolbar">
          <div className="search-field">
            <Search size={18} />

            <input
              aria-label="Search validation rules"
              placeholder="Search validation findings..."
              value={search}
              onChange={event =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter issue severity"
            value={severity}
            onChange={event =>
              setSeverity(event.target.value)
            }
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="error">Error</option>
            <option value="warning">Warning</option>
            <option value="info">Information</option>
          </select>

          <button
            className="refresh-button"
            onClick={exportReport}
            disabled={filtered.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>

        <div className="table-scroll">
          <table className="research-table">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Validation finding</th>
                <th>Severity</th>
                <th>Issues</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(row => (
                <tr key={row.rule_code}>
                  <td className="rule-code">
                    {row.rule_code}
                  </td>

                  <td>
                    <strong>{row.rule_name}</strong>

                    <p className="rule-explanation">
                      {explanations[row.rule_code] ??
                        'No explanation available.'}
                    </p>
                  </td>

                  <td>
                    <span
                      className={
                        `severity-tag severity-${row.severity}`
                      }
                    >
                      {row.severity}
                    </span>
                  </td>

                  <td className="numeric-cell">
                    {row.issue_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="empty-state">
              No matching validation findings.
            </div>
          )}
        </div>

        <div className="panel-note">
          Showing {filtered.length} of {data.issues.length}
          {' '}validation rules with findings.
          CSV export includes the current filtered summary.
        </div>
      </section>

      <section className="panel integrity-policy">
        <h2>Record assessment policy</h2>

        <div className="policy-grid">
          <div>
            <ShieldCheck color="#15998c" size={25} />
            <h3>Accepted</h3>
            <p>
              No issues identified by the configured
              validation rules. This does not establish
              clinical validity.
            </p>
          </div>

          <div>
            <ShieldAlert color="#d9a441" size={25} />
            <h3>Flagged</h3>
            <p>
              Warning-level findings require documented
              limitations and careful research use.
            </p>
          </div>

          <div>
            <ShieldX color="#cf716c" size={25} />
            <h3>Quarantined</h3>
            <p>
              Error or critical findings prevent routine
              inclusion in the current training dataset.
            </p>
          </div>
        </div>
      </section>

      <div className="scientific-notice">
        <ShieldAlert size={24} />

        <div>
          <strong>Validation limitations</strong>

          <p>
            Findings reflect the configured validation
            rules, not an independent clinical audit.
            Counts aggregate completed validation runs
            and may include repeated assessments if
            datasets are revalidated.
          </p>
        </div>
      </div>
    </>
  )
}
