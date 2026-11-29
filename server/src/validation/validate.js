// Small helper shared by controllers that validate with Zod.
//
// `message` holds the FIRST problem in plain words, because the client shows
// only `message` to the user. `errors` lists every problem for anyone who
// wants the detail. The response shape matches the profile route.
function sendValidationError(res, error) {
  const errors = error.issues.map((issue) => ({
    field: issue.path.join(".") || "body",
    message: issue.message,
  }));

  return res.status(400).json({
    success: false,
    message: errors[0].message,
    errors,
  });
}

module.exports = { sendValidationError };
