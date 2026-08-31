/**
 * masking.js — ABDM (Ayushman Bharat Digital Mission) PII Masking Utilities
 *
 * Complies with the National Health Data Management Policy (NHDMP) requirement
 * that Patient Identifiable Information must be anonymised in transit-facing
 * views accessible to non-clinical personnel (e.g. ambulance drivers).
 *
 * Rules implemented:
 *   - Names  : first letter of each word visible; remaining chars -> '*'
 *   - ABHA ID: only the last segment (4 digits) visible; middle groups -> '****'
 */

/**
 * Masks a patient full name for the driver view.
 * @param {string|null|undefined} fullName
 * @returns {string}  e.g. "Suresh Reddy" -> "S***** R****"
 */
export function maskName(fullName) {
  if (!fullName || typeof fullName !== 'string') return '-';
  return fullName
    .trim()
    .split(/\s+/)
    .map(word => word.length === 0 ? '' : word[0] + '*'.repeat(word.length - 1))
    .join(' ');
}

/**
 * Masks the middle digit groups of an ABHA ID.
 * Format: ABHA-XXXX-XXXX-XXXX  ->  ABHA-****-****-XXXX
 * @param {string|null|undefined} abhaId
 * @returns {string}  e.g. "ABHA-9812-4412-8801" -> "ABHA-****-****-8801"
 */
export function maskAbha(abhaId) {
  if (!abhaId || typeof abhaId !== 'string') return 'ABHA-NOT-REGISTERED';
  const parts = abhaId.split('-');
  if (parts.length === 4 && parts[0] === 'ABHA') {
    return `ABHA-****-****-${parts[3]}`;
  }
  return abhaId.slice(0, 5) + '****-****-' + abhaId.slice(-4);
}
