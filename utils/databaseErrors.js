function isUniqueViolation(error, constraint) {
  return error?.code === "23505" &&
    (!constraint || error.constraint === constraint);
}

module.exports = { isUniqueViolation };
