export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordResponse {
  message: string;
  strengthTier: 'Fair' | 'Good' | 'Strong';
}

export interface AuthFieldError {
  field: string;
  message: string;
}

export class AuthApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: AuthFieldError[];

  constructor(
    status: number,
    code = 'API_ERROR',
    message = 'Request failed.',
    fieldErrors?: AuthFieldError[]
  ) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

interface RawAuthErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    fieldErrors?: AuthFieldError[];
  };
}

export async function changePassword(
  payload: ChangePasswordPayload
): Promise<ChangePasswordResponse> {
  const res = await fetch('/api/auth/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as
    | ChangePasswordResponse
    | RawAuthErrorEnvelope;

  if (!res.ok) {
    const errPayload = (data as RawAuthErrorEnvelope)?.error;
    throw new AuthApiError(
      res.status,
      errPayload?.code || 'PASSWORD_CHANGE_FAILED',
      errPayload?.message || 'Unable to update password.',
      errPayload?.fieldErrors
    );
  }

  return data as ChangePasswordResponse;
}
