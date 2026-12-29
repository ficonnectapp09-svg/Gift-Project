export const extractApiError = (error) => {
  if (!error) {
    return 'An unexpected error occurred.';
  }
  if (typeof error === 'string') {
    return error;
  }
  if (error.response?.data) {
    const data = error.response.data;
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      return data.errors.map((e) => e.message || String(e)).join(', ');
    }
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }
  if (error.message === 'Network Error') {
    return 'Unable to reach the Wedding Platform server. Please check your internet connection.';
  }
  return error.message || 'Unable to complete request.';
};

export const isCancelledError = (error) =>
  error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED';
