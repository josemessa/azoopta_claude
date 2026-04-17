import { useEffect } from 'react';
import { useForm, UseFormReturn } from 'react-hook-form';

export function useFormPersistence<T>(
  formProps: Parameters<typeof useForm<T>>[0],
  storageKey: string
): UseFormReturn<T> {
  const form = useForm(formProps);

  // Load saved values on mount
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        form.reset(parsed);
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  // Save values on change
  useEffect(() => {
    const subscription = form.watch((values) => {
      localStorage.setItem(storageKey, JSON.stringify(values));
    });
    return () => subscription.unsubscribe();
  }, [form, storageKey]);

  // Clear on submit
  const handleSubmit = (onValid: (data: T) => void) => {
    return form.handleSubmit((data) => {
      localStorage.removeItem(storageKey);
      onValid(data);
    });
  };

  return { ...form, handleSubmit };
}