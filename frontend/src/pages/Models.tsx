import { useEffect, useState } from 'react'
import {
  Brain,
  Cpu,
  Target,
  Layers,
  RefreshCw,
  Download,
  AlertTriangle,
  Search,
  X,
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
  Cell,
} from 'recharts'

import { api } from '../services/api'
import type { ModelResult } from '../types'

type Metric = 'mae' | 'rmse' | 'r2'

const metricLabels: Record<Metric, string> = {
  mae: 'Mean absolute error (D)',
  rmse: 'Root mean squared error (D)',
  r2: 'Coefficient of determination',
}

const featureLabels: Record<string, string> = {
  age_years: 'Age (years)',
  sex: 'Sex',
  pre_sphere_d: 'Preoperative sphere',
  pre_cylinder_d: 'Preoperative cylinder',
  pre_axis_deg: 'Preoperative axis',
  j0: 'Astigmatism power vector J0',
  j45: 'Astigmatism power vector J45',
  pre_iop_mmhg: 'Intraocular pressure',
  pre_cct_um: 'Central corneal thickness',
  pre_acd_mm: 'Anterior chamber depth',
  pre_reported_se_d: 'Reported spherical equivalent',
  pre_calculated_se_d: 'Calculated spherical equivalent',
}

function formatMetric(value: number | null) {
  return value === null
    ? 'Unavailable'
    : Number(value).toFixed(4)
}

function csvCell(value: unknown) {
  let text = String(value ?? '')

  if (
    typeof value === 'string' &&
    /^[=+\-@\t\r\n]/.test(text) &&
    !/^-?\d+(\.\d+)?$/.test(text)
  ) {
    text = "'" + text
  }

  return '"' + text.replace(/"/g, '""') + '"'
}

export default function Models() {
  const [models, setModels] = useState<ModelResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [metric, setMetric] = useState<Metric>('mae')
  const [algorithm, setAlgorithm] = useState('all')
  const [featureSet, setFeatureSet] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] =
    useState<ModelResult | null>(null)

  useEffect(() => {
    let active = true

    api.models()
      .then(response => {
        if (!active) return
        setModels(response.models)
        setError('')
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve AI experiments'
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
    setSelected(null)
    setRefresh(value => value + 1)
  }

  if (loading) {
    return (
      <div className="loading-panel">
        <RefreshCw className="spinner" size={28} />
        Retrieving artificial intelligence experiments...
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-panel">
        <AlertTriangle size={30} />
        <h2>AI laboratory unavailable</h2>
        <p>{error}</p>
        <button onClick={reload}>Try again</button>
      </div>
    )
  }

  const algorithms = [
    ...new Set(models.map(row => row.algorithm)),
  ].sort()

  const featureSets = [
    ...new Set(models.map(row => row.feature_set)),
  ].sort()

  const validMae = models.filter(
    row => row.mae !== null
  )

  const lowestMae = validMae.length
    ? Math.min(...validMae.map(row => Number(row.mae)))
    : null

  const baseline = models.find(
    row =>
      row.algorithm.toLowerCase().includes('dummy') &&
      row.feature_set === 'default'
  )

  const filtered = models
    .filter(row =>
      (algorithm === 'all' ||
        row.algorithm === algorithm) &&
      (featureSet === 'all' ||
        row.feature_set === featureSet) &&
      [
        row.algorithm,
        row.feature_set,
        row.experiment_code,
        ...row.features,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )
    .sort((a, b) => {
      const av = a[metric]
      const bv = b[metric]

      if (av === null && bv === null) return 0
      if (av === null) return 1
      if (bv === null) return -1

      return metric === 'r2'
        ? Number(bv) - Number(av)
        : Number(av) - Number(bv)
    })

  const chartData = filtered
    .filter(row => row[metric] !== null)
    .map(row => ({
      id: row.model_run_id,
      name: `${row.algorithm} (${row.feature_set})`,
      value: Number(row[metric]),
      algorithm: row.algorithm,
    }))

  const cards = [
    {
      label: 'Model configurations',
      value: models.length,
      icon: Brain,
    },
    {
      label: 'Distinct algorithms',
      value: algorithms.length,
      icon: Cpu,
    },
    {
      label: 'Feature-set labels',
      value: featureSets.length,
      icon: Layers,
    },
    {
      label: 'Lowest observed MAE',
      value: lowestMae === null
        ? 'Unavailable'
        : `${lowestMae.toFixed(4)} D`,
      icon: Target,
    },
  ]

  function exportResults() {
    const rows = [
      [
        'Model run ID',
        'Experiment',
        'Algorithm',
        'Feature set',
        'Observations',
        'CV folds',
        'CV repeats',
        'MAE (D)',
        'RMSE (D)',
        'R2',
        'MAE fold SD (D)',
        'Features',
        'Patient independence verified',
        'Clinical use',
      ],
      ...filtered.map(row => [
        row.model_run_id,
        row.experiment_code,
        row.algorithm,
        row.feature_set,
        row.observation_count,
        row.cv_folds,
        row.cv_repeats,
        row.mae,
        row.rmse,
        row.r2,
        row.mae_sd,
        row.features.join('; '),
        row.patient_independence_verified,
        row.clinical_use,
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
    link.download = 'houshbin-ai-benchmark-results.csv'

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">HOUSHBIN AI</div>

          <h1>Artificial intelligence laboratory</h1>

          <p>
            Explore machine-learning configurations,
            feature sensitivity and predictive performance.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={reload}
        >
          <RefreshCw size={16} />
          Refresh experiments
        </button>
      </section>

      <section className="stats-grid ai-stats">
        {cards.map(({ label, value, icon: Icon }) => (
          <article className="stat-card" key={label}>
            <div className="stat-icon">
              <Icon size={22} />
            </div>

            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>

      <section className="panel ai-panel">
        <div className="chart-heading">
          <div>
            <h2>Model performance benchmark</h2>
            <p>{metricLabels[metric]}</p>
          </div>

          <div className="metric-selector">
            {(['mae', 'rmse', 'r2'] as Metric[]).map(item => (
              <button
                key={item}
                className={metric === item ? 'active' : ''}
                aria-pressed={metric === item}
                onClick={() => setMetric(item)}
              >
                {item === 'r2' ? 'R²' : item.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="integrity-toolbar">
          <select
            className="filter-select"
            aria-label="Filter algorithm"
            value={algorithm}
            onChange={event =>
              setAlgorithm(event.target.value)
            }
          >
            <option value="all">All algorithms</option>

            {algorithms.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            aria-label="Filter feature set"
            value={featureSet}
            onChange={event =>
              setFeatureSet(event.target.value)
            }
          >
            <option value="all">All feature sets</option>

            {featureSets.map(item => (
              <option key={item} value={item}>
                {item.replace(/_/g, ' ')}
              </option>
            ))}
          </select>

          <div className="search-field">
            <Search size={18} />

            <input
              aria-label="Search model configurations"
              placeholder="Search models or features..."
              value={search}
              onChange={event =>
                setSearch(event.target.value)
              }
            />
          </div>
        </div>

        {chartData.length > 0 ? (
          <ResponsiveContainer
            width="100%"
            height={Math.max(240, chartData.length * 35)}
          >
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{
                left: 15,
                right: 25,
                top: 10,
                bottom: 10,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
              />

              <XAxis
                type="number"
                fontSize={12}
                domain={['auto', 'auto']}
              />

              <YAxis
                type="category"
                dataKey="name"
                width={180}
                fontSize={11}
              />

              <Tooltip />

              <ReferenceLine x={0} stroke="#687e89" />

              {baseline &&
                baseline[metric] !== null && (
                <ReferenceLine
                  x={Number(baseline[metric])}
                  stroke="#d9a441"
                  strokeDasharray="5 4"
                  label={{
                    value: 'Dummy baseline',
                    position: 'insideTopRight',
                    fontSize: 10,
                  }}
                />
              )}

              <Bar
                dataKey="value"
                name={metricLabels[metric]}
                maxBarSize={22}
              >
                {chartData.map(row => (
                  <Cell
                    key={row.id}
                    fill={
                      row.algorithm
                        .toLowerCase()
                        .includes('dummy')
                        ? '#d9a441'
                        : row.algorithm
                          .toLowerCase()
                          .includes('tabpfn')
                          ? '#547888'
                          : '#168a91'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="empty-state">
            No matching model configurations.
          </div>
        )}

        <div className="panel-note">
          {metric === 'r2'
            ? 'Higher R² is better. Negative mean fold R² indicates weak predictive performance.'
            : 'Lower prediction error is better. Errors are expressed in diopters.'}
          {' '}Results are averages across cross-validation folds.
          The dashed reference, when available, represents
          the default dummy baseline.
        </div>
      </section>

      <section className="panel ai-panel">
        <div className="chart-heading">
          <div>
            <h2>Experimental model registry</h2>
            <p>
              Showing {filtered.length} of {models.length}
              {' '}model configurations.
            </p>
          </div>

          <button
            className="refresh-button"
            onClick={exportResults}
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
                <th>Algorithm</th>
                <th>Feature set</th>
                <th>MAE (D)</th>
                <th>RMSE (D)</th>
                <th>R²</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(row => (
                <tr key={row.model_run_id}>
                  <td>
                    <strong>{row.algorithm}</strong>
                  </td>

                  <td>
                    {row.feature_set.replace(/_/g, ' ')}
                  </td>

                  <td className="numeric-cell">
                    {formatMetric(row.mae)}
                  </td>

                  <td>{formatMetric(row.rmse)}</td>

                  <td
                    className={
                      row.r2 !== null && row.r2 < 0
                        ? 'negative-metric'
                        : ''
                    }
                  >
                    {formatMetric(row.r2)}
                  </td>

                  <td>
                    <button
                      className="detail-button"
                      onClick={() => setSelected(row)}
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <section className="panel ai-panel model-details">
          <div className="chart-heading">
            <div>
              <div className="eyebrow">
                MODEL CONFIGURATION
              </div>

              <h2>{selected.algorithm}</h2>

              <p>{selected.experiment_code}</p>
            </div>

            <button
              className="refresh-button"
              aria-label="Close model details"
              onClick={() => setSelected(null)}
            >
              <X size={18} />
              Close
            </button>
          </div>

          <dl className="metadata-list">
            <div>
              <dt>Feature set</dt>
              <dd>{selected.feature_set}</dd>
            </div>

            <div>
              <dt>Research observations</dt>
              <dd>{selected.observation_count}</dd>
            </div>

            <div>
              <dt>Cross-validation</dt>
              <dd>
                {selected.cv_folds} folds ×
                {' '}{selected.cv_repeats} repeats
              </dd>
            </div>

            <div>
              <dt>Mean absolute error</dt>
              <dd>{formatMetric(selected.mae)} D</dd>
            </div>

            <div>
              <dt>MAE standard deviation across folds</dt>
              <dd>{formatMetric(selected.mae_sd)}</dd>
            </div>

            <div>
              <dt>Patient independence verified</dt>
              <dd>
                {selected.patient_independence_verified
                  ? 'Yes'
                  : 'No'}
              </dd>
            </div>

            <div>
              <dt>Clinical use</dt>
              <dd>
                {selected.clinical_use
                  ? 'Enabled'
                  : 'Not permitted'}
              </dd>
            </div>
          </dl>

          <h3>Training features</h3>

          <div className="feature-tags">
            {selected.features.map(feature => (
              <span key={feature}>
                {featureLabels[feature] ?? feature}
              </span>
            ))}
          </div>

          <p className="model-identifier">
            Run ID: {selected.model_run_id}
          </p>
        </section>
      )}

      <section className="panel ai-panel">
        <h2>Evaluation methodology</h2>

        <div className="interpretation-grid">
          <div>
            <Target size={24} color="#168a91" />

            <h3>Mean absolute error</h3>

            <p>
              Average absolute difference between
              predicted and observed refractive outcomes.
              Lower values indicate smaller errors.
            </p>
          </div>

          <div>
            <Layers size={24} color="#168a91" />

            <h3>Root mean squared error</h3>

            <p>
              Prediction error with greater weighting
              of larger deviations. Lower values are
              preferable.
            </p>
          </div>

          <div>
            <Brain size={24} color="#168a91" />

            <h3>Coefficient of determination</h3>

            <p>
              Measures predictive performance relative
              to the observed mean. Negative values
              indicate performance below that reference
              within the evaluated fold.
            </p>
          </div>
        </div>
      </section>

      <div className="scientific-notice">
        <AlertTriangle size={24} />

        <div>
          <strong>Experimental AI — not clinical AI</strong>

          <p>
            The current models were evaluated using a
            small flagged SMILE research dataset.
            Patient independence has not been verified.
            Differences between configurations do not
            establish statistically significant superiority.
            No model is approved for clinical prediction.
          </p>
        </div>
      </div>
    </>
  )
}
