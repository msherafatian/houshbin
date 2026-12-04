import type {
  OverviewResponse,
  ExperimentsResponse,
  IntegrityResponse,
  ModelsResponse,
  OutcomesResponse,
  DatasetsResponse,
} from '../types'

const API_BASE = '/api/v1'

async function request<T>(
  endpoint: string
): Promise<T> {
  const response = await fetch(
    `${API_BASE}/${endpoint}`,
    {
      headers: {
        Accept: 'application/json',
      },
    }
  )

  if (!response.ok) {
    throw new Error(
      `API request failed: ${response.status}`
    )
  }

  return response.json() as Promise<T>
}

export const api = {
  experiments: () =>
    request<ExperimentsResponse>('experiments'),

  overview: () =>
    request<OverviewResponse>('overview'),

  integrity: () =>
    request<IntegrityResponse>('integrity'),

  models: () =>
    request<ModelsResponse>('models'),

  outcomes: () =>
    request<OutcomesResponse>('outcomes'),

  datasets: () =>
    request<DatasetsResponse>('datasets'),
}
