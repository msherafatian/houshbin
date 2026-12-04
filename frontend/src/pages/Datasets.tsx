import { useEffect, useState } from 'react'
import {
  Database,
  Layers,
  FileText,
  ExternalLink,
  Search,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'

import { api } from '../services/api'
import type { Dataset } from '../types'

function safeSourceUrl(value: string | null) {
  if (!value) return null

  try {
    const url = new URL(value)

    return ['https:', 'http:'].includes(url.protocol)
      ? url.href
      : null
  } catch {
    return null
  }
}

export default function Datasets() {
  const [datasets, setDatasets] = useState<Dataset[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true

    api.datasets()
      .then(response => {
        if (!active) return
        setDatasets(response.datasets)
        setError('')
      })
      .catch((err: unknown) => {
        if (!active) return

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve datasets'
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

  const totalRecords = datasets.reduce(
    (sum, dataset) =>
      sum + Number(dataset.imported_records),
    0
  )

  const totalBatches = datasets.reduce(
    (sum, dataset) =>
      sum + Number(dataset.import_batches),
    0
  )

  const filtered = datasets.filter(dataset =>
    [
      dataset.name,
      dataset.description,
      dataset.dataset_version,
      dataset.license,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  )

  if (loading) {
    return (
      <div className="loading-panel">
        <RefreshCw className="spinner" size={28} />
        Retrieving research datasets...
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-panel">
        <AlertTriangle size={30} />
        <h2>Dataset catalogue unavailable</h2>
        <p>{error}</p>
        <button onClick={reload}>Try again</button>
      </div>
    )
  }

  const statistics = [
    {
      label: 'Registered data sources',
      value: datasets.length,
      icon: Database,
    },
    {
      label: 'Imported records',
      value: totalRecords,
      icon: FileText,
    },
    {
      label: 'Import batches',
      value: totalBatches,
      icon: Layers,
    },
  ]

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">HOUSHBIN DATA</div>
          <h1>Research datasets</h1>
          <p>
            Explore scientific data sources, provenance
            and import history.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={reload}
        >
          <RefreshCw size={16} />
          Refresh catalogue
        </button>
      </section>

      <section className="stats-grid catalogue-stats">
        {statistics.map(({ label, value, icon: Icon }) => (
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
            aria-label="Search datasets"
            placeholder="Search research datasets..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>

        <span className="result-count">
          {filtered.length} of {datasets.length} sources
        </span>
      </div>

      <section className="dataset-grid">
        {filtered.map((dataset, index) => {
          const sourceUrl = safeSourceUrl(
            dataset.source_url
          )

          return (
            <article
              className="panel dataset-card"
              key={`${dataset.name}-${dataset.dataset_version}-${index}`}
            >
              <div className="dataset-heading">
                <div className="stat-icon">
                  <Database size={23} />
                </div>

                <div>
                  <h2>{dataset.name}</h2>
                  <p>
                    {dataset.description ||
                      'No description recorded'}
                  </p>
                </div>
              </div>

              <dl className="metadata-list">
                <div>
                  <dt>Dataset version</dt>
                  <dd>
                    {dataset.dataset_version ||
                      'Not recorded'}
                  </dd>
                </div>

                <div>
                  <dt>Imported records</dt>
                  <dd>
                    {Number(
                      dataset.imported_records
                    ).toLocaleString()}
                  </dd>
                </div>

                <div>
                  <dt>Import batches</dt>
                  <dd>{dataset.import_batches}</dd>
                </div>

                <div>
                  <dt>Recorded license</dt>
                  <dd>
                    {dataset.license ||
                      'Not yet recorded'}
                  </dd>
                </div>
              </dl>

              {!dataset.license && (
                <div className="dataset-warning">
                  <AlertTriangle size={16} />
                  Licensing must be verified before
                  redistribution.
                </div>
              )}

              {sourceUrl && (
                <a
                  className="source-link"
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View original dataset
                  <ExternalLink size={15} />
                </a>
              )}
            </article>
          )
        })}
      </section>

      {filtered.length === 0 && (
        <div className="panel empty-state">
          <Database size={30} />
          <h2>No matching datasets</h2>
          <p>Try a different search term.</p>
        </div>
      )}

      <section className="panel provenance-panel">
        <h2>Scientific data provenance</h2>
        <p>
          HOUSHBIN separates original imported records
          from standardized research observations and
          experimental machine-learning datasets.
        </p>

        <div className="provenance-flow">
          {[
            'Original source',
            'Raw records',
            'Integrity assessment',
            'Research observations',
            'AI experiments',
          ].map((stage, index) => (
            <div className="provenance-step" key={stage}>
              <span>{index + 1}</span>
              <strong>{stage}</strong>
            </div>
          ))}
        </div>

        <div className="panel-note">
          <ShieldCheck size={18} />
          Imported record counts do not represent
          verified independent patients or
          clinically validated observations.
        </div>
      </section>
    </>
  )
}
