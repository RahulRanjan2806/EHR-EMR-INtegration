import { extractName } from '../patient/patient.mapper.js';

export function mapProvider(practitioner) {
  return {
    ehr_id: practitioner.id,
    display_name: extractDisplayName(practitioner.name),
  };
}

// prefer name.text (already formatted by Epic) over assembling prefix+given+family
export function extractDisplayName(names = []) {
  if (!Array.isArray(names) || names.length === 0) return null;

  const official = names.find((n) => n.use === 'official') ?? names[0];
  if (official.text) return official.text;

  const { given, family } = extractName(names);
  const prefix = Array.isArray(official.prefix) ? official.prefix.join(' ') : null;

  const full = [prefix, given, family].filter(Boolean).join(' ').trim();
  return full || null;
}
