import { config } from '../../config/env.js';
import { logger } from '../../shared/utils/logger.js';
import { httpRequest } from '../../shared/utils/httpClient.js';
import { getAccessToken } from './epic.auth.service.js';

async function authHeaders() {
  const token = await getAccessToken();
  return {
    authorization: `Bearer ${token}`,
    accept: 'application/fhir+json',
  };
}

/**
 * @param {string} resourceType e.g. "Patient" | "Appointment"
 * @param {Record<string,string>} [searchParams]
 * @returns {Promise<object[]>}
 */
export async function searchAll(resourceType, searchParams = {}) {
  const params = new URLSearchParams({
    _count: String(config.fhir.pageSize),
    ...searchParams,
  });

  let nextUrl = `${config.epic.fhirBaseUrl}/${resourceType}?${params.toString()}`;
  const resources = [];
  let page = 0;

  while (nextUrl) {
    page += 1;
    const { body: bundle } = await httpRequest(nextUrl, {
      headers: await authHeaders(),
    });

    const entries = bundle?.entry ?? [];
    for (const entry of entries) {
      if (entry.resource) resources.push(entry.resource);
    }

    logger.debug(
      { resourceType, page, pageCount: entries.length, total: resources.length },
      'Fetched FHIR page',
    );

    // follow the server's next link as-is, never reconstruct it
    nextUrl = findNextLink(bundle);
  }

  logger.info(
    { resourceType, total: resources.length, pages: page },
    'Completed FHIR search',
  );
  return resources;
}

/**
 * Reads a single resource by reference, e.g. "Practitioner/abc123".
 * Returns null on a missing/failed reference instead of throwing, so one bad
 * reference doesn't take down the whole ingest.
 */
export async function readByReference(reference) {
  if (!reference) return null;

  const url = reference.startsWith('http')
    ? reference
    : `${config.epic.fhirBaseUrl}/${reference}`;

  try {
    const { body } = await httpRequest(url, { headers: await authHeaders() });
    return body ?? null;
  } catch (err) {
    logger.warn(
      { reference, err: err.message },
      'Failed to resolve FHIR reference, skipping',
    );
    return null;
  }
}

function findNextLink(bundle) {
  const links = bundle?.link ?? [];
  const next = links.find((l) => l.relation === 'next');
  return next?.url ?? null;
}
