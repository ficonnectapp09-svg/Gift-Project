/**
 * Normalizes Axios and runtime errors into user-friendly messages.
 */
export const parseApiError = (error) => {
  if (!error) {
    return {
      message: 'An unexpected error occurred.',
      status: null,
      code: 'UNKNOWN_ERROR',
      fieldErrors: {},
    };
  }

  if (error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
    return {
      message: 'Request was cancelled.',
      status: null,
      code: 'CANCELED',
      isCanceled: true,
      fieldErrors: {},
    };
  }

  if (error.response) {
    const { status, data } = error.response;
    const serverMessage =
      data?.message ||
      data?.error ||
      (status === 401
        ? 'Your session has expired. Please sign in again.'
        : status === 403
          ? 'You are not authorized to perform this action.'
          : status === 404
            ? 'The requested resource was not found.'
            : status >= 500
              ? 'Server error. Please try again later.'
              : 'Request failed. Please check your input.');

    return {
      message: serverMessage,
      status,
      code: data?.code || `HTTP_${status}`,
      fieldErrors: data?.errors || data?.fieldErrors || {},
    };
  }

  if (error.request) {
    return {
      message: 'Unable to reach the server. Please check your internet connection or API configuration.',
      status: null,
      code: 'NETWORK_ERROR',
      fieldErrors: {},
    };
  }

  return {
    message: error.message || 'An unexpected error occurred.',
    status: null,
    code: 'CLIENT_ERROR',
    fieldErrors: {},
  };
};
