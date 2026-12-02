export const extractAuthError = (err, fallbackMessage) => {
  const validationErrors = err.response?.data?.errors;

  if (Array.isArray(validationErrors) && validationErrors.length > 0) {
    return validationErrors.map((item) => item.message).join(" ");
  }

  return err.response?.data?.message || fallbackMessage;
};
