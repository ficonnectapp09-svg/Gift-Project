import { useCallback, useState } from 'react';

export const useForm = (initialValues, validateFn) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const setFieldValue = useCallback(
    (name, value) => {
      const next = { ...values, [name]: value };
      setValues(next);
      if (validateFn && touched[name]) {
        const nextErrors = validateFn(next);
        setErrors((errPrev) => ({ ...errPrev, [name]: nextErrors[name] }));
      }
    },
    [touched, validateFn, values],
  );

  const setFieldTouched = useCallback(
    (name) => {
      setTouched((prev) => ({ ...prev, [name]: true }));
      if (validateFn) {
        const nextErrors = validateFn(values);
        setErrors((errPrev) => ({ ...errPrev, [name]: nextErrors[name] }));
      }
    },
    [validateFn, values],
  );

  const validateAll = useCallback(() => {
    if (!validateFn) {
      return true;
    }
    const nextErrors = validateFn(values);
    setErrors(nextErrors);
    const allTouched = {};
    Object.keys(values).forEach((key) => {
      allTouched[key] = true;
    });
    setTouched(allTouched);
    return Object.keys(nextErrors).length === 0;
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
    setFieldValue,
    setFieldTouched,
    validateAll,
    resetForm,
    setValues,
  };
};
