export function sendSuccess(res, { statusCode = 200, code = 'OK', message = 'Success', data = null, meta = undefined } = {}) {
  const payload = {
    success: true,
    code,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Unexpected error', details = undefined } = {}) {
  const payload = {
    success: false,
    code,
    message,
  };
  if (details !== undefined) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
}
