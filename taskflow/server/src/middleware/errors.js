export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) return next(error);
  if (error.code === 11000) return response.status(409).json({ message: 'An account with that email already exists.' });
  if (error.type === 'entity.parse.failed') return response.status(400).json({ message: 'Send a valid JSON body.' });
  if (error.name === 'ValidationError') return response.status(400).json({ message: 'Check the submitted fields.' });
  const status = error.status >= 400 && error.status <= 599 ? error.status : 500;
  if (status >= 500) console.error(error.name, error.message);
  return response.status(status).json({ message: status >= 500 ? 'The server could not complete the request.' : error.message });
}
