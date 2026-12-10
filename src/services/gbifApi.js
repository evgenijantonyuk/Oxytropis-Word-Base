import { LOCAL_DESCRIPTIONS } from '../data/oxytropisDescriptions'
import { normalizeTaxonName } from '../utils/taxonHelpers'

const authorCache = new Map();

export async function fetchTaxonAuthor(scientificName, signal) {
    const cleanName = normalizeTaxonName(scientificName);
    if (!cleanName) return '';

    const local = LOCAL_DESCRIPTIONS[cleanName];
    if (local?.author) return local.author;

    if (authorCache.has(cleanName)) return authorCache.get(cleanName);

    try {
        const url = `https://gbif.org{encodeURIComponent(cleanName)}&kingdom=Plantae&strict=true`;
        const response = await fetch(url, { signal });
        if (!response.ok) return '';

        const data = await response.json();
        let authorship = data.authorship || '';

        if (!authorship && data.scientificName && data.scientificName.startsWith(cleanName)) {
            authorship = data.scientificName.slice(cleanName.length).trim();
        }

        authorCache.set(cleanName, authorship);
        return authorship;
    } catch {
        return '';
    }
}
