import { useState, type ChangeEvent } from 'react';

type FieldEvent = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

/**
 * Keeps the text of a form's inputs. All values are strings (the browser's native type);
 * pages convert them to numbers when building the request body.
 * `bind('name')` returns { value, onChange } to spread onto a form field component.
 */
export function useFormValues<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);

  const setValue = (key: keyof T, value: string) => setValues((current) => ({ ...current, [key]: value }));

  const bind = (key: keyof T) => ({
    value: values[key],
    onChange: (event: FieldEvent) => setValue(key, event.target.value),
  });

  return { values, bind, setValue };
}
