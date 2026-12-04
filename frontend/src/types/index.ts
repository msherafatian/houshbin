export interface Statistics {
  raw_records: number
  research_observations: number
  measurements: number
  quality_issues: number
  experiments: number
  model_configurations: number
  evaluation_metrics: number
  fold_results: number
  model_artifacts: number
}

export interface OverviewResponse {
  platform: string
  research_only: boolean
  statistics: Statistics
}

export interface Assessment {
  status: string
  record_count: number
}

export interface QualityIssue {
  rule_code: string
  rule_name: string
  severity: string
  issue_count: number
}

export interface IntegrityResponse {
  assessments: Assessment[]
  issues: QualityIssue[]
  research_only: boolean
}

export interface ModelResult {
  model_run_id: string
  experiment_code: string
  algorithm: string
  feature_set: string
  features: string[]
  observation_count: number
  cv_folds: number
  cv_repeats: number
  patient_independence_verified: boolean
  clinical_use: boolean
  mae: number | null
  rmse: number | null
  r2: number | null
  mae_sd: number | null
}

export interface ModelsResponse {
  models: ModelResult[]
  clinical_use: boolean
  mae_unit: string
}

export interface OutcomeMeasurement {
  timepoint: string
  observation_count: number
  mean_se_d: number
  sd_se_d: number | null
  min_se_d: number
  max_se_d: number
}

export interface OutcomesResponse {
  procedure: string
  unit: string
  measurements: OutcomeMeasurement[]
  patient_independence_verified: boolean
  research_only: boolean
}

export interface Dataset {
  name: string
  description: string | null
  source_url: string | null
  dataset_version: string | null
  license: string | null
  import_batches: number
  imported_records: number
}

export interface DatasetsResponse {
  datasets: Dataset[]
}

export interface Experiment {
  experiment_id: string
  experiment_code: string
  dataset_name: string
  mapping_version: string
  observation_count: number
  target_description: string | null
  cv_folds: number
  cv_repeats: number
  software_versions: Record<string, unknown>
  patient_independence_verified: boolean
  clinical_use: boolean
  model_configurations: number
}

export interface ExperimentsResponse {
  experiments: Experiment[]
}
