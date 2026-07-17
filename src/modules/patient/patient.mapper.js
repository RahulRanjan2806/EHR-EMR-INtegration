// pick the best name from FHIR HumanName[], preferring use="official"
export function extractName(names = []) {
  if (!Array.isArray(names) || names.length === 0) {
    return { given: null, family: null };
  }
  const official = names.find((n) => n.use === 'official') ?? names[0];
  const given = Array.isArray(official.given)
    ? official.given.join(' ').trim() || null
    : null;
  return { given, family: official.family ?? null };
}

// system=phone entries only, preferring mobile > home > whatever's first
export function extractPhone(telecom = []) {
  if (!Array.isArray(telecom)) return null;
  const phones = telecom.filter((t) => t.system === 'phone' && t.value);
  if (phones.length === 0) return null;

  const byUse = (use) => phones.find((p) => p.use === use);
  const chosen = byUse('mobile') ?? byUse('home') ?? phones[0];
  return chosen.value ?? null;
}

export function mapPatient(patient) {
  const { given, family } = extractName(patient.name);
  return {
    ehr_id: patient.id,
    given_name: given,
    family_name: family,
    phone: extractPhone(patient.telecom),
  };
}
