/** Small client-side checks that mirror the Bean Validation rules in the backend request DTOs. */

export function checkText(
  value: string,
  label: string,
  rules: { required?: boolean; max?: number },
): string | undefined {
  const trimmed = value.trim();
  if (rules.required && !trimmed) return `${label} is required`;
  if (rules.max && trimmed.length > rules.max) return `${label} must be at most ${rules.max} characters`;
  return undefined;
}

export function checkNumber(
  value: string,
  label: string,
  rules: { required?: boolean; min?: number; max?: number; integer?: boolean; decimals?: number },
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return rules.required ? `${label} is required` : undefined;
  const number = Number(trimmed);
  if (!Number.isFinite(number)) return `${label} must be a number`;
  if (rules.integer && !Number.isInteger(number)) return `${label} must be a whole number`;
  if (rules.min !== undefined && number < rules.min) return `${label} must be at least ${rules.min}`;
  if (rules.max !== undefined && number > rules.max) return `${label} must be at most ${rules.max}`;
  if (rules.decimals !== undefined) {
    const fraction = trimmed.split('.')[1];
    if (fraction && fraction.length > rules.decimals) return `${label} allows up to ${rules.decimals} decimals`;
  }
  return undefined;
}

/** Removes undefined entries so `Object.keys(errors).length` tells whether the form is valid. */
export function compactErrors(errors: Record<string, string | undefined>): Record<string, string> {
  const result: Record<string, string> = {};
  Object.entries(errors).forEach(([key, message]) => {
    if (message) result[key] = message;
  });
  return result;
}
