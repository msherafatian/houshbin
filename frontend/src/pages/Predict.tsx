import { useState } from 'react'
import {
  Brain,
  AlertTriangle,
  RefreshCw,
  RotateCcw,
  Activity,
} from 'lucide-react'

const initialValues = {
  age_years: 32,
  sex: 'female',
  pre_sphere_d: -5,
  pre_cylinder_d: -0.75,
  pre_axis_deg: 180,
  pre_iop_mmhg: 15,
  pre_cct_um: 550,
  pre_acd_mm: 3.2,
}

type Inputs = typeof initialValues

type NumericField = Exclude<keyof Inputs, 'sex'>

const fields: {
  key: NumericField
  label: string
  unit: string
  min: number
  max: number
  step: number
}[] = [
  {
    key: 'age_years',
    label: 'Age',
    unit: 'years',
    min: 23, max: 40, step: 1,
  },
  {
    key: 'pre_sphere_d',
    label: 'Preoperative sphere',
    unit: 'D',
    min: -8, max: -1, step: 0.25,
  },
  {
    key: 'pre_cylinder_d',
    label: 'Preoperative cylinder',
    unit: 'D',
    min: -2.5, max: 0, step: 0.25,
  },
  {
    key: 'pre_axis_deg',
    label: 'Astigmatism axis',
    unit: 'degrees',
    min: 0, max: 180, step: 1,
  },
  {
    key: 'pre_iop_mmhg',
    label: 'Intraocular pressure',
    unit: 'mmHg',
    min: 10, max: 23, step: 0.1,
  },
  {
    key: 'pre_cct_um',
    label: 'Central corneal thickness',
    unit: 'µm',
    min: 491, max: 630, step: 1,
  },
  {
    key: 'pre_acd_mm',
    label: 'Anterior chamber depth',
    unit: 'mm',
    min: 2.61, max: 3.86, step: 0.01,
  },
]

interface PredictionResult {
  predicted_se_d: number
  procedure: string
  followup_label: string
  model_version: string
  algorithm: string
  training_observations: number
  reference_cv_mae: number
  reference_cv_r2: number
  warnings: string[]
}

export default function Predict() {
  const [values, setValues] =
    useState<Inputs>(initialValues)

  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [result, setResult] =
    useState<PredictionResult | null>(null)

  async function predict() {
    if (!confirmed || loading) return

    setLoading(true)
    setResult(null)
    setError('')

    try {
      const response = await fetch(
        '/api/v1/predictions/smile',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...values,
            synthetic_confirmed: true,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Input validation failed.'
        )
      }

      setResult(data as PredictionResult)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Prediction failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setValues(initialValues)
    setConfirmed(false)
    setResult(null)
    setError('')
  }

  const preoperativeSE =
    values.pre_sphere_d +
    values.pre_cylinder_d / 2

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="eyebrow">
            HOUSHBIN PREDICT
          </div>

          <h1>Experimental prediction laboratory</h1>

          <p>
            Explore executable machine-learning
            inference using synthetic measurements.
          </p>
        </div>

        <button
          className="refresh-button"
          disabled={loading}
          onClick={reset}
        >
          <RotateCcw size={16} />
          Reset example
        </button>
      </section>

      <div className="scientific-notice connect-notice">
        <AlertTriangle size={24} />

        <div>
          <strong>Research demonstration only</strong>

          <p>
            Do not enter real patient measurements.
            This model is not clinically validated
            and must not guide surgical decisions.
          </p>
        </div>
      </div>

      <div className="prediction-grid">
        <section className="panel">
          <h2>Synthetic ophthalmic measurements</h2>

          <p>
            SMILE procedure · Four-year outcome
          </p>

          <form
            onSubmit={event => {
              event.preventDefault()
              void predict()
            }}
          >
            <fieldset
              disabled={loading}
              className="prediction-fieldset"
            >
              <div className="prediction-fields">
                {fields.map(field => (
                  <label key={field.key}>
                    <span>{field.label}</span>

                    <div className="prediction-input">
                      <input
                        type="number"
                        required
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={values[field.key]}
                        onChange={event => {
                          setValues(previous => ({
                            ...previous,
                            [field.key]:
                              event.target.valueAsNumber,
                          }))

                          setResult(null)
                        }}
                      />

                      <span>{field.unit}</span>
                    </div>

                    <small>
                      Training range:
                      {' '}{field.min} to {field.max}
                    </small>
                  </label>
                ))}

                <label>
                  <span>Sex</span>

                  <select
                    className="filter-select"
                    value={values.sex}
                    onChange={event => {
                      setValues(previous => ({
                        ...previous,
                        sex: event.target.value,
                      }))

                      setResult(null)
                    }}
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </label>
              </div>

              <div className="formula">
                Calculated preoperative SE:
                {' '}{preoperativeSE.toFixed(3)} D
              </div>

              <label className="consent-check">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={event => {
                    setConfirmed(event.target.checked)
                    setResult(null)
                  }}
                />

                These measurements are synthetic
                and are not from a real patient.
              </label>

              <button
                type="submit"
                className="primary-button"
                disabled={!confirmed || loading}
              >
                {loading
                  ? <RefreshCw
                      className="spinner"
                      size={18}
                    />
                  : <Brain size={18} />}

                {loading
                  ? 'Generating prediction...'
                  : 'Generate experimental prediction'}
              </button>
            </fieldset>
          </form>

          {error && (
            <div className="upload-error" role="alert">
              {error}
            </div>
          )}
        </section>

        <section className="panel prediction-output">
          <div className="stat-icon">
            <Activity size={25} />
          </div>

          <h2>Experimental model output</h2>

          <p>
            Predicted four-year spherical equivalent
          </p>

          {result ? (
            <>
              <div className="prediction-value">
                {result.predicted_se_d.toFixed(3)}
                {' '}D
              </div>

              <dl className="metadata-list">
                <div>
                  <dt>Algorithm</dt>
                  <dd>{result.algorithm}</dd>
                </div>

                <div>
                  <dt>Model version</dt>
                  <dd>{result.model_version}</dd>
                </div>

                <div>
                  <dt>Training observations</dt>
                  <dd>{result.training_observations}</dd>
                </div>

                <div>
                  <dt>Reference CV MAE</dt>
                  <dd>
                    {result.reference_cv_mae.toFixed(4)} D
                  </dd>
                </div>

                <div>
                  <dt>Reference mean fold R²</dt>
                  <dd>
                    {result.reference_cv_r2.toFixed(4)}
                  </dd>
                </div>

                <div>
                  <dt>Prediction interval</dt>
                  <dd>Not established</dd>
                </div>
              </dl>

              <div className="prediction-warnings">
                {result.warnings.map(warning => (
                  <p key={warning}>{warning}</p>
                ))}
              </div>
            </>
          ) : (
            <div className="prediction-placeholder">
              <Brain size={45} />

              <h3>Awaiting inference</h3>

              <p>
                Submit synthetic measurements
                to execute the registered model.
              </p>
            </div>
          )}
        </section>
      </div>

      <section className="panel ai-panel">
        <h2>Inference architecture</h2>

        <div className="provenance-flow">
          {[
            'Synthetic inputs',
            'Input validation',
            'Feature engineering',
            'Ridge inference',
            'Research output',
          ].map((stage, index) => (
            <div className="provenance-step" key={stage}>
              <span>{index + 1}</span>
              <strong>{stage}</strong>
            </div>
          ))}
        </div>

        <p>
          The model predicts refractive spherical
          equivalent, not visual acuity, surgical
          success or individual regression probability.
          Reference cross-validation error is not
          a patient-specific uncertainty interval.
        </p>
      </section>
    </>
  )
}
