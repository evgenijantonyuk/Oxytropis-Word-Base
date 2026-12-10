const API_BASE = ['https://', 'api.', 'inaturalist.org', '/v1/taxa'].join('');
const OXYTROPIS_TAXON_ID = 72276;
export const PER_PAGE = 20;

const responseCache = new Map();
const MAX_CACHE_SIZE = 150;

// Очередь запросов для защиты от 429 Too Many Requests
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL_MS = 350;
let queueTail = Promise.resolve();

function enqueueThrottled(fn, signal) {
    if (signal?.aborted) {
        return Promise.reject(new DOMException('Aborted', 'AbortError'));
    }

    const task = queueTail.then(async () => {
        if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError');
        }
        const now = Date.now();
        const waitMs = Math.max(0, lastRequestTime + MIN_REQUEST_INTERVAL_MS - now);
        if (waitMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, waitMs));
        }
        if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError');
        }
        lastRequestTime = Date.now();
        return fn();
    });

    queueTail = task.catch(() => {});
    return task;
}

function setCache(key, value) {
    if (responseCache.size >= MAX_CACHE_SIZE) {
        const firstKey = responseCache.keys().next().value;
        responseCache.delete(firstKey);
    }
    responseCache.set(key, value);
}

async function fetchJsonCached(url, signal) {
    if (responseCache.has(url)) {
        return responseCache.get(url);
    }

    const data = await enqueueThrottled(async () => {
        if (responseCache.has(url)) {
            return responseCache.get(url);
        }

        let response = await fetch(url, { signal });

        if (response.status === 429) {
            await new Promise((resolve) => setTimeout(resolve, 2500));
            if (signal?.aborted) {
                throw new DOMException('Aborted', 'AbortError');
            }
            response = await fetch(url, { signal });
        }

        if (!response.ok) {
            throw new Error(`Ошибка сервера: ${response.status}`);
        }

        const json = await response.json();
        setCache(url, json);
        return json;
    }, signal);

    return data;
}

export function buildListUrl(speciesQuery, pageNum = 1, perPage = PER_PAGE) {
    const cleanSpecies = speciesQuery.trim();
    const baseParams = `taxon_id=${OXYTROPIS_TAXON_ID}&rank=species&locale=ru&per_page=${perPage}&page=${pageNum}`;

    if (cleanSpecies) {
        const fullQuery = `Oxytropis ${cleanSpecies}`;
        return `${API_BASE}?q=${encodeURIComponent(fullQuery)}&${baseParams}`;
    }

    return `${API_BASE}?${baseParams}&order_by=observations_count`;
}

export async function fetchOxytropisList(speciesQuery, pageNum = 1, signal) {
    const url = buildListUrl(speciesQuery, pageNum, PER_PAGE);
    return fetchJsonCached(url, signal);
}

export async function fetchOxytropisSuggestions(query, signal) {
    const url = buildListUrl(query, 1, 7);
    try {
        const data = await fetchJsonCached(url, signal);
        return data.results || [];
    } catch {
        return [];
    }
}

export async function fetchTaxonPhotos(taxonId, signal) {
    if (!taxonId || typeof taxonId !== 'number') return [];
    const url = `${API_BASE}/${taxonId}?locale=ru`;
    try {
        const result = await fetchJsonCached(url, signal);
        const details = result.results?.[0];

        if (!details?.taxon_photos?.length) return [];

        return details.taxon_photos
            .slice(0, 8)
            .map((item) => ({
                id: item.photo.id,
                large: item.photo.large_url || item.photo.medium_url,
                thumb: item.photo.square_url || item.photo.medium_url,
            }))
            .filter((p) => p.large);
    } catch {
        return [];
    }
}
