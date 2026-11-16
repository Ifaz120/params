// Last two middlewares in the chain: unknown routes, then any error that
// was thrown or passed to next(). Without them Express answers with an
// HTML page that can include a stack trace.

const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
};

// Express recognises an error handler by its four parameters, so `next`
// must stay in the signature even though it is unused.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Errors from the body parser (bad JSON, body too large) carry a 4xx status.
  const status = err.status ?? err.statusCode ?? 500;

  if (status === 413) {
    return res.status(413).json({ success: false, message: "Request body is too large." });
  }

  if (status >= 400 && status < 500) {
    return res.status(status).json({ success: false, message: "Invalid request." });
  }

  // Anything else is our bug. Log it for us, but never show details to the client.
  if (process.env.NODE_ENV !== "test") {
    console.error("Unhandled error:", err);
  }

  return res.status(500).json({ success: false, message: "Something went wrong on the server." });
};

module.exports = { notFound, errorHandler };
