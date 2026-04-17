import { useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';

export function useFormPersistence<T extends Record<string, unknown>>(
  formProps: Parameters<typeof useForm>[0],
  storageKey: string
) {
  const form = useForm(formProps);

  // Load saved values on mount
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        form.reset(parsed as Partial<T>);
      } catch {
        // Ignore parse errors
      }
    }
  }, [form, storageKey]);

  // Save values on change
  useEffect(() => {
    const subscription = form.watch((values) => {
      localStorage.setItem(storageKey, JSON.stringify(values));
    });
    return () => subscription.unsubscribe();
  }, [form, storageKey]);

  // Clear on submit
  const handleSubmit = useCallback((onValid: (data: T) => void) => {
    return form.handleSubmit((data) => {
      localStorage.removeItem(storageKey);
      onValid(data as T);
    });
  }, [form, storageKey]);

  return { ...form, handleSubmit };
}