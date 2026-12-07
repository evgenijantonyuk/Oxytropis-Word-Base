const API_BASE = ['https://', 'api.', 'inaturalist.org', '/v1/taxa'].join('');
const OXYTROPIS_TAXON_ID = 72276;
export const PER_PAGE = 20;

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
    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`Ошибка сервера: ${response.status}`);
    }
    return response.json();
}

export async function fetchOxytropisSuggestions(query, signal) {
    const url = buildListUrl(query, 1, 7);
    const response = await fetch(url, { signal });
    if (!response.ok) {
        return [];
    }
    const data = await response.json();
    return data.results || [];
}

export async function fetchTaxonPhotos(taxonId, signal) {
    const response = await fetch(`${API_BASE}/${taxonId}?locale=ru`, { signal });
    if (!response.ok) return [];

    const result = await response.json();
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
}
