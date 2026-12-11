import { getCachedResponse, setCachedResponse } from '../utils/apiCache';

const BASE_URL = ['https://', 'api.', 'inaturalist.org', '/v1'].join('');

// 1. Кэшированный запрос списка (для App.jsx)
export async function fetchOxytropisList(query = '', page = 1, signal) {
    const normalizedQuery = query.trim().toLowerCase();
    const cacheKey = `list_${normalizedQuery}_p${page}`;

    const cached = getCachedResponse(cacheKey);
    if (cached) {
        return cached;
    }

    const params = new URLSearchParams({
        taxon_id: '72276',
        rank: 'species',
        per_page: '28',
        page: String(page),
        locale: 'ru',
    });

    if (normalizedQuery) {
        params.set('q', normalizedQuery);
    }

    const response = await fetch(`${BASE_URL}/taxa?${params.toString()}`, {
        signal,
    });

    if (!response.ok) {
        throw new Error(`Ошибка iNaturalist API: ${response.status}`);
    }

    const data = await response.json();
    setCachedResponse(cacheKey, data);
    return data;
}

// 2. Кэшированный запрос подсказок для автодополнения (для SearchAutocomplete.jsx)
export async function fetchOxytropisSuggestions(query, signal) {
    const normalizedQuery = (query || '').trim().toLowerCase();
    if (!normalizedQuery) return [];

    const cacheKey = `suggest_${normalizedQuery}`;
    const cached = getCachedResponse(cacheKey);
    if (cached) {
        return cached;
    }

    const params = new URLSearchParams({
        taxon_id: '72276',
        rank: 'species',
        per_page: '10',
        q: normalizedQuery,
        locale: 'ru',
    });

    const response = await fetch(`${BASE_URL}/taxa/autocomplete?${params.toString()}`, {
        signal,
    });

    if (!response.ok) {
        throw new Error(`Ошибка автодополнения: ${response.status}`);
    }

    const data = await response.json();
    const results = data.results || [];
    setCachedResponse(cacheKey, results);
    return results;
}
// 3. Кэшированный запрос фотографий таксона по ID (для PlantModal.jsx)
export async function fetchTaxonPhotos(taxonId, signal) {
    if (!taxonId || String(taxonId).startsWith('local-')) return [];

    const cacheKey = `taxon_photos_${taxonId}`;
    const cached = getCachedResponse(cacheKey);
    if (cached) {
        return cached;
    }

    const response = await fetch(`${BASE_URL}/taxa/${taxonId}?locale=ru`, {
        signal,
    });

    if (!response.ok) {
        throw new Error(`Ошибка загрузки фото таксона: ${response.status}`);
    }

    const json = await response.json();
    const taxon = json.results?.[0];

    const photos = (taxon?.taxon_photos || [])
        .map((item) => {
            const p = item.photo;
            if (!p) return null;

            const baseUrl = p.medium_url || p.url || '';
            const large =
                p.large_url ||
                (baseUrl ? baseUrl.replace('/square.', '/large.').replace('/medium.', '/large.') : '');
            const thumb =
                p.square_url ||
                (baseUrl ? baseUrl.replace('/large.', '/square.').replace('/medium.', '/square.') : '');

            if (!large) return null;

            return {
                id: p.id || `${taxonId}_${Math.random()}`,
                large,
                thumb: thumb || large,
            };
        })
        .filter(Boolean);

    setCachedResponse(cacheKey, photos);
    return photos;
}
