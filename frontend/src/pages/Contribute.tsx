import { useState } from 'react'
import {
  UploadCloud,
  Download,
  FileText,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Database,
} from 'lucide-react'

interface ValidationIssue {
  record: number
  field: string
  severity: string
  message: string
}

interface ValidationReport {
  schema_version: string
  mode: string
  record_count: number
  passed: number
  flagged: number
  invalid: number
  total_issues: number
  severity_counts: Record<string, number>
  issues: ValidationIssue[]
  issues_truncated: boolean
  persistent_storage: boolean
  clinical_use: boolean
}

const BASE = '/api/v1/contributions'

export default function Contribute() {
  const [file, setFile] = useState<File | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] =
    useState<ValidationReport | null>(null)

  async function validateFile() {
    if (!file || !confirmed || loading) return

    setLoading(true)
    setError('')
    setReport(null)

    try {
      const form = new FormData()

      form.append('file', file)
      form.append('synthetic_confirmed', 'true')

      const response = await fetch(
        `${BASE}/validate`,
        {
          method: 'POST',
          body: form,
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof result.detail === 'string'
            ? result.detail
            : JSON.stringify(result.detail)
        )
      }

      setReport(result as ValidationReport)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Validation failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  function downloadReport() {
    if (!report) return

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      { type: 'application/json' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'houshbin-validation-report.json'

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
            HOUSHBIN CONNECT
          </div>

          <h1>Contribute research data</h1>

          <p>
            Standardized ophthalmic data collection,
            validation and collaborative research.
          </p>
        </div>
      </section>

      <div className="scientific-notice connect-notice">
        <AlertTriangle size={24} />

        <div>
          <strong>Synthetic data demonstration</strong>

          <p>
            Do not upload real patient information,
            medical records or identifiable data.
            Permanent clinical submissions are
            currently disabled.
          </p>
        </div>
      </div>

      <section className="panel ai-panel">
        <div className="eyebrow">STEP 01</div>

        <h2>Prepare your dataset</h2>

        <p>
          Download the standardized contribution
          template or a fictional example dataset.
        </p>

        <div className="template-grid">
          <a
            className="template-card"
            href={`${BASE}/template`}
          >
            <FileText size={28} color="#168a91" />

            <div>
              <strong>Blank CSV template</strong>
              <span>20 standardized clinical fields</span>
            </div>

            <Download size={20} />
          </a>

          <a
            className="template-card"
            href={`${BASE}/template?example=true`}
          >
            <Database size={28} color="#168a91" />

            <div>
              <strong>Synthetic example</strong>
              <span>Three fictional research records</span>
            </div>

            <Download size={20} />
          </a>
        </div>
      </section>

      <section className="panel ai-panel">
        <div className="eyebrow">STEP 02</div>

        <h2>Upload and validate</h2>

        <p>
          Select a synthetic CSV file to evaluate
          its structure and data quality.
        </p>

        <label className="upload-zone">
          <UploadCloud size={40} color="#168a91" />

          <strong>
            {file ? file.name : 'Choose a CSV file'}
          </strong>

          <span>
            {file
              ? `${(file.size / 1024).toFixed(1)} KB`
              : 'UTF-8 CSV · Maximum 2 MB'}
          </span>

          <input
            type="file"
            accept=".csv,text/csv"
            disabled={loading}
            onChange={event => {
              const selected =
                event.target.files?.[0] ?? null

              setReport(null)
              setError('')
              setConfirmed(false)

              if (
                selected &&
                selected.size > 2 * 1024 * 1024
              ) {
                setFile(null)
                setError('File exceeds the 2 MB limit.')
                event.target.value = ''
                return
              }

              setFile(selected)
            }}
          />
        </label>

        <label className="consent-check">
          <input
            type="checkbox"
            checked={confirmed}
            disabled={loading}
            onChange={event =>
              setConfirmed(event.target.checked)
            }
          />

          <span>
            I confirm that this file contains only
            synthetic data and no real patient
            information.
          </span>
        </label>

        <button
          className="primary-button"
          disabled={!file || !confirmed || loading}
          onClick={validateFile}
        >
          {loading
            ? <RefreshCw className="spinner" size={18} />
            : <ShieldCheck size={18} />}

          {loading
            ? 'Validating dataset...'
            : 'Validate dataset'}
        </button>

        {error && (
          <div className="upload-error" role="alert">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}
      </section>

      {report && (
        <section className="panel ai-panel">
          <div className="chart-heading">
            <div>
              <div className="eyebrow">STEP 03</div>

              <h2>Validation report</h2>

              <p>
                {report.record_count} records examined.
                Schema version {report.schema_version}.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={downloadReport}
            >
              <Download size={16} />
              Export report
            </button>
          </div>

          <div className="validation-results">
            {[
              {
                label: 'Passed',
                value: report.passed,
                color: '#15998c',
              },
              {
                label: 'Flagged',
                value: report.flagged,
                color: '#d9a441',
              },
              {
                label: 'Invalid',
                value: report.invalid,
                color: '#cf716c',
              },
            ].map(item => (
              <div key={item.label}>
                <strong style={{ color: item.color }}>
                  {item.value}
                </strong>

                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <h3>
            Validation findings ({report.total_issues})
          </h3>

          {report.issues.length === 0 ? (
            <div className="validation-success">
              <ShieldCheck size={22} />

              No issues identified by the
              configured screening rules.
            </div>
          ) : (
            <div className="table-scroll">
              <table className="research-table">
                <thead>
                  <tr>
                    <th>Record</th>
                    <th>Field</th>
                    <th>Severity</th>
                    <th>Finding</th>
                  </tr>
                </thead>

                <tbody>
                  {report.issues.map((issue, index) => (
                    <tr key={index}>
                      <td>{issue.record}</td>

                      <td className="rule-code">
                        {issue.field}
                      </td>

                      <td>
                        <span
                          className={
                            `severity-tag severity-${issue.severity}`
                          }
                        >
                          {issue.severity}
                        </span>
                      </td>

                      <td>{issue.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {report.issues_truncated && (
            <p className="panel-note">
              The report displays only the first
              1,000 issues.
            </p>
          )}

          <div className="panel-note">
            Validation does not establish clinical
            validity. Uploaded records have not
            been registered in the research database.
          </div>
        </section>
      )}

      <section className="panel ai-panel">
        <h2>Collaborative research workflow</h2>

        <div className="provenance-flow">
          {[
            'Prepare data',
            'Upload CSV',
            'Validate',
            'Scientific review',
            'Controlled integration',
          ].map((stage, index) => (
            <div className="provenance-step" key={stage}>
              <span>{index + 1}</span>
              <strong>{stage}</strong>
            </div>
          ))}
        </div>

        <p>
          Scientific review and permanent data
          integration will be enabled after
          authentication, authorization and
          research governance are implemented.
        </p>
      </section>
    </>
  )
}
