export function sendSuccess(res, { statusCode = 200, message = 'Operation successful', data = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(res, { statusCode = 500, message = 'Internal server error', code = 'INTERNAL_ERROR' } = {}) {
  return res.status(statusCode).json({
    success: false,
    message,
    code,
  });
}
