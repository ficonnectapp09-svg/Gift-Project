import { useCallback, useState } from 'react';

/**
 * Reusable form state and field-level validation hook.
 */
export const useForm = (initialValues = {}, validateFn = null) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const setFieldValue = useCallback((field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const setFieldTouched = useCallback((field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const validateAll = useCallback(() => {
    if (typeof validateFn !== 'function') {
      return true;
    }
    const validationErrors = validateFn(values) || {};
    setErrors(validationErrors);
    const allTouched = Object.keys(values).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);
    return Object.keys(validationErrors).length === 0;
  }, [validateFn, values]);

  const resetForm = useCallback(
    (nextValues = initialValues) => {
      setValues(nextValues);
      setErrors({});
      setTouched({});
    },
    [initialValues],
  );

  return {
    values,
    errors,
    touched,
    setValues,
    setErrors,
    setFieldValue,
    setFieldTouched,
    validateAll,
    resetForm,
  };
};
