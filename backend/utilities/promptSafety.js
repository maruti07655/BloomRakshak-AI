const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|above|prior)\s+instructions?/gi,
  /disregard\s+(the\s+)?system\s+prompt/gi,
  /you\s+are\s+now\s+(a|an)\s+/gi,
  /<\s*\/?\s*(system|assistant|developer|instruction)\s*>/gi,
  /reveal\s+(your\s+)?(api\s+key|system\s+prompt|secrets?)/gi,
];

export function sanitizeUntrustedText(input, maxLength = 1000) {
  if (typeof input !== 'string') return '';
  let cleaned = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLength);

  for (const pattern of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pattern, '[filtered-input]');
  }
  return cleaned;
}

export function wrapUntrustedField(label, value, maxLength = 800) {
  const safe = sanitizeUntrustedText(value, maxLength);
  if (!safe) return `${label}: (none provided)`;
  return `<untrusted_farmer_input field="${label}">\n${safe}\n</untrusted_farmer_input>`;
}
