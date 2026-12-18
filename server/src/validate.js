export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validate(body, rules) {
  const errors = {};
  const clean = {};
  for (const [field, rule] of Object.entries(rules)) {
    const raw = body?.[field];
    if (raw === undefined || raw === null || raw === '') {
      if (rule.required) errors[field] = 'is required';
      continue;
    }
    if (rule.type === 'array') {
      if (!Array.isArray(raw)) { errors[field] = 'must be an array'; continue; }
      clean[field] = raw.map((v) => String(v).trim()).filter(Boolean);
      continue;
    }
    const value = String(raw).trim();
    if (rule.min && value.length < rule.min) errors[field] = `must be at least ${rule.min} characters`;
    else if (rule.max && value.length > rule.max) errors[field] = `must be at most ${rule.max} characters`;
    else if (rule.email && !EMAIL_RE.test(value)) errors[field] = 'must be a valid email';
    else if (rule.oneOf && !rule.oneOf.includes(value)) errors[field] = `must be one of: ${rule.oneOf.join(', ')}`;
    else clean[field] = value;
  }
  if (Object.keys(errors).length) throw new HttpError(400, 'Validation failed', errors);
  return clean;
}
