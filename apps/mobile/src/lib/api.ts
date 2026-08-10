export type HealthResponse = {
  status: string;
  service: string;
  version: string;
  environment: string;
  request_id: string;
};

type ErrorResponse = {
  error?: {
    code?: string;
    message?: string;
    request_id?: string;
  };
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getApiUrl(): string {
  const value = process.env.EXPO_PUBLIC_API_URL;
  if (!value) {
    throw new ApiError(
      'Set EXPO_PUBLIC_API_URL in apps/mobile/.env.local, then restart Expo.',
      undefined,
      'MISSING_API_URL',
    );
  }
  return value.replace(/\/$/, '');
}

async function parseError(response: Response): Promise<ApiError> {
  let body: ErrorResponse = {};
  try {
    body = (await response.json()) as ErrorResponse;
  } catch {
    // A proxy or server can return a non-JSON error. Preserve the HTTP status.
  }
  return new ApiError(
    body.error?.message ?? `The API returned ${response.status}.`,
    response.status,
    body.error?.code,
    body.error?.request_id ?? response.headers.get('X-Request-ID') ?? undefined,
  );
}

export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${getApiUrl()}/health`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw await parseError(response);
  }
  return (await response.json()) as HealthResponse;
}

