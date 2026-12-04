import { useEffect, useState } from 'react'
import {
  FlaskConical,
  Brain,
  Repeat,
  Database,
  RefreshCw,
  Download,
  AlertTriangle,
  Search,
  ChevronDown,
  ChevronUp,
  Code,
  GitBranch,
  ShieldCheck,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import { api } from '../services/api'
import type {
  Experiment,
  ModelResult,
  Statistics,
} from '../types'

function experimentTitle(code: string) {
  const value = code.toLowerCase()

  if (value.includes('sensitivity')) {
    return 'Feature sensitivity analysis'
  }

  if (value.includes('tabpfn')) {
    return 'TabPFN foundation model'
  }

  if (value.includes('baseline')) {
    return 'Baseline machine learning'
  }

  return code.replace(/_/g, ' ')
}

function experimentDescription(code: string) {
  const value = code.toLowerCase()

  if (value.includes('sensitivity')) {
    return 'Evaluates how alternative representations of preoperative refractive measurements affect predictive performance.'
  }

  if (value.includes('tabpfn')) {
    return 'Evaluates a pretrained tabular foundation model on the standardized SMILE research dataset.'
  }

  if (value.includes('baseline')) {
    return 'Establishes conventional machine-learning benchmarks and a dummy reference model.'
  }

  return 'Registered scientific research experiment.'
}

function formatMetric(value: number | null) {
  return value === null
    ? 'Unavailable'
    : Number(value).toFixed(4)
}

function evaluationFits(experiment: Experiment) {
  return (
    Number(experiment.model_configurations) *
    Number(experiment.cv_folds) *
    Number(experiment.cv_repeats)
  )
}

export default function Experiments() {
  const [experiments, setExperiments] =
    useState<Experiment[]>([])

  const [models, setModels] =
    useState<ModelResult[]>([])

  const [statistics, setStatistics] =
    useState<Statistics | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] =
    useState<string[]>([])

  useEffect(() => {
    let active = true

    Promise.all([
      api.experiments(),
      api.models(),
      api.overview(),
    ])
      .then(([experimentData, modelData, overview]) => {
        if (!active) return

        setExperiments(experimentData.experiments)
        setModels(modelData.models)
        setStatistics(overview.statistics)
        setError('')
      })
      .catch((err: unknown) => {
        if (!active) return

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve experiments'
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

  function toggleExperiment(id: string) {
    setExpanded(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    )
  }

  function exportExperiment(experiment: Experiment) {
    const report = {
      platform: 'HOUSHBIN',
      report_type: 'experiment_summary',
      exported_at: new Date().toISOString(),
      research_only: true,
      experiment,
      model_configurations: models.filter(
        model =>
          model.experiment_code ===
          experiment.experiment_code
      ),
      limitations: [
        'Patient independence has not been verified.',
        'Clinical predictive validity has not been established.',
        'This summary does not contain individual patient records.',
        'This export does not include trained model weights.',
      ],
    }

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      { type: 'application/json' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    const filename = experiment.experiment_code
      .replace(/[^a-zA-Z0-9_-]/g, '_')

    link.href = url
    link.download = `${filename}_summary.json`

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (loading) {
    return (
      <div className="loading-panel">
        <RefreshCw className="spinner" size={28} />
        Retrieving scientific experiments...
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-panel">
        <AlertTriangle size={30} />
        <h2>Experiment explorer unavailable</h2>
        <p>{error}</p>
        <button onClick={reload}>Try again</button>
      </div>
    )
  }

  const totalFits = experiments.reduce(
    (sum, experiment) =>
      sum + evaluationFits(experiment),
    0
  )

  const cards = [
    {
      label: 'Registered experiments',
      value: experiments.length,
      icon: FlaskConical,
    },
    {
      label: 'Model configurations',
      value: models.length,
      icon: Brain,
    },
    {
      label: 'Configured CV fits',
      value: totalFits,
      icon: Repeat,
    },
    {
      label: 'Stored fold results',
      value: statistics?.fold_results ?? 0,
      icon: Database,
    },
  ]

  const filtered = experiments.filter(experiment =>
    [
      experiment.experiment_code,
      experimentTitle(experiment.experiment_code),
      experiment.dataset_name,
      experiment.mapping_version,
      experiment.target_description,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  )

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">HOUSHBIN LAB</div>

          <h1>Scientific experiments</h1>

          <p>
            Explore experimental methodology,
            research provenance and reproducibility.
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

            <strong>{value.toLocaleString()}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>

      <div className="catalogue-toolbar">
        <div className="search-field">
          <Search size={18} />

          <input
            aria-label="Search scientific experiments"
            placeholder="Search experiments..."
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />
        </div>

        <span className="result-count">
          {filtered.length} of {experiments.length}
          {' '}experiments
        </span>
      </div>

      <section className="experiment-list">
        {filtered.map(experiment => {
          const isExpanded = expanded.includes(
            experiment.experiment_id
          )

          const associatedModels = models.filter(
            model =>
              model.experiment_code ===
              experiment.experiment_code
          )

          return (
            <article
              className="panel experiment-card"
              key={experiment.experiment_id}
            >
              <div className="experiment-header">
                <div className="stat-icon">
                  <FlaskConical size={23} />
                </div>

                <div className="experiment-title">
                  <h2>
                    {experimentTitle(
                      experiment.experiment_code
                    )}
                  </h2>

                  <span className="experiment-code">
                    {experiment.experiment_code}
                  </span>

                  <p>
                    {experimentDescription(
                      experiment.experiment_code
                    )}
                  </p>
                </div>

                <span className="registered-tag">
                  Registered
                </span>
              </div>

              <div className="experiment-statistics">
                <div>
                  <strong>
                    {experiment.observation_count}
                  </strong>
                  <span>Observations</span>
                </div>

                <div>
                  <strong>
                    {experiment.model_configurations}
                  </strong>
                  <span>Configurations</span>
                </div>

                <div>
                  <strong>
                    {experiment.cv_folds} ×
                    {' '}{experiment.cv_repeats}
                  </strong>
                  <span>CV design</span>
                </div>

                <div>
                  <strong>
                    {evaluationFits(experiment)}
                  </strong>
                  <span>Configured fits</span>
                </div>
              </div>

              <div className="experiment-actions">
                <button
                  className="refresh-button"
                  aria-expanded={isExpanded}
                  onClick={() =>
                    toggleExperiment(
                      experiment.experiment_id
                    )
                  }
                >
                  {isExpanded
                    ? <ChevronUp size={17} />
                    : <ChevronDown size={17} />}

                  {isExpanded
                    ? 'Hide experiment details'
                    : 'Inspect experiment'}
                </button>

                <button
                  className="refresh-button"
                  onClick={() =>
                    exportExperiment(experiment)
                  }
                >
                  <Download size={16} />
                  Export JSON
                </button>
              </div>

              {isExpanded && (
                <div className="experiment-details">
                  <h3>Dataset provenance</h3>

                  <dl className="metadata-list">
                    <div>
                      <dt>Dataset</dt>
                      <dd>{experiment.dataset_name}</dd>
                    </div>

                    <div>
                      <dt>Mapping version</dt>
                      <dd>
                        {experiment.mapping_version}
                      </dd>
                    </div>

                    <div>
                      <dt>Prediction target</dt>
                      <dd>
                        {experiment.target_description ||
                          'Not recorded in report'}
                      </dd>
                    </div>

                    <div>
                      <dt>Patient independence verified</dt>
                      <dd>
                        {experiment.patient_independence_verified
                          ? 'Yes'
                          : 'No'}
                      </dd>
                    </div>

                    <div>
                      <dt>Clinical use</dt>
                      <dd>
                        {experiment.clinical_use
                          ? 'Enabled'
                          : 'Not permitted'}
                      </dd>
                    </div>
                  </dl>

                  <h3>Software environment</h3>

                  <div className="software-grid">
                    {Object.entries(
                      experiment.software_versions ?? {}
                    ).map(([name, version]) => (
                      <div key={name}>
                        <Code size={16} />

                        <span>{name}</span>

                        <strong>
                          {typeof version === 'object'
                            ? JSON.stringify(version)
                            : String(version)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  {Object.keys(
                    experiment.software_versions ?? {}
                  ).length === 0 && (
                    <p>No software versions recorded.</p>
                  )}

                  <h3>Associated model configurations</h3>

                  <div className="table-scroll">
                    <table className="research-table">
                      <thead>
                        <tr>
                          <th>Algorithm</th>
                          <th>Feature set</th>
                          <th>MAE (D)</th>
                          <th>RMSE (D)</th>
                          <th>R²</th>
                        </tr>
                      </thead>

                      <tbody>
                        {associatedModels.map(model => (
                          <tr key={model.model_run_id}>
                            <td>{model.algorithm}</td>
                            <td>{model.feature_set}</td>
                            <td>
                              {formatMetric(model.mae)}
                            </td>
                            <td>
                              {formatMetric(model.rmse)}
                            </td>
                            <td>
                              {formatMetric(model.r2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Link
                    className="source-link"
                    to="/models"
                  >
                    <Brain size={16} />
                    Open AI benchmarking laboratory
                  </Link>

                  <p className="model-identifier">
                    Experiment ID:
                    {' '}{experiment.experiment_id}
                  </p>
                </div>
              )}
            </article>
          )
        })}
      </section>

      {filtered.length === 0 && (
        <div className="panel empty-state">
          <FlaskConical size={30} />
          <h2>No matching experiments</h2>
          <p>Try another search term.</p>
        </div>
      )}

      <section className="panel ai-panel">
        <h2>Research reproducibility architecture</h2>

        <div className="provenance-flow">
          {[
            'Versioned dataset',
            'Data validation',
            'Feature engineering',
            'Model evaluation',
            'Experiment registry',
          ].map((stage, index) => (
            <div
              className="provenance-step"
              key={stage}
            >
              <span>{index + 1}</span>
              <strong>{stage}</strong>
            </div>
          ))}
        </div>

        <div className="interpretation-grid">
          <div>
            <Database size={24} color="#168a91" />

            <h3>Persistent experiment records</h3>

            <p>
              PostgreSQL stores experiment metadata,
              model configurations, aggregate metrics
              and available fold-level results.
            </p>
          </div>

          <div>
            <GitBranch size={24} color="#168a91" />

            <h3>Version-controlled pipelines</h3>

            <p>
              Research and training scripts are
              maintained in the project repository.
              Software dependencies are recorded
              separately.
            </p>
          </div>

          <div>
            <ShieldCheck size={24} color="#168a91" />

            <h3>Controlled model release</h3>

            <p>
              Experimental evaluations are separated
              from deployable model artifacts.
              Clinical deployment requires additional
              validation and governance.
            </p>
          </div>
        </div>
      </section>

      <div className="scientific-notice">
        <AlertTriangle size={24} />

        <div>
          <strong>Reproducibility limitations</strong>

          <p>
            Configured cross-validation fits are
            calculated from registered experiment
            designs. Individual fold results are
            available only for experiments that
            recorded them. Exact reproducibility
            requires additional dataset snapshots,
            split identifiers and source-code
            version tracking.
          </p>
        </div>
      </div>
    </>
  )
}
