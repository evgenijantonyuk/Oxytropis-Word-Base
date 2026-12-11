import { LOCAL_DESCRIPTIONS } from '../data/oxytropisDescriptions';
import { normalizeTaxonName, stripHtmlTags, buildLocalPhoto } from '../utils/taxonHelpers';
import { parseWikipediaUrl, fetchWikipediaDistribution, fetchWikipediaSummary } from './wikipediaApi';
import { fetchTaxonAuthor } from './gbifApi';
import { getCachedResponse, setCachedResponse } from '../utils/apiCache';

export function getLocalDescription(scientificName) {
    const normalized = normalizeTaxonName(scientificName);
    return LOCAL_DESCRIPTIONS[normalized] || null;
}

export function getAllLocalOxytropis() {
    return Object.entries(LOCAL_DESCRIPTIONS).map(([latinName, data]) => {
        const firstSentence = (data.text || '').split('.')[0].trim();
        const commonName = /^остролодочник\b/i.test(firstSentence) ? firstSentence : '';

        return {
            id: `local-${latinName.toLowerCase().replace(/\s+/g, '-')}`,
            name: latinName,
            author: data.author || '',
            preferred_common_name: data.russianName || commonName,
            default_photo: buildLocalPhoto(data),
            isLocalOnly: true,
            localData: data,
        };
    });
}

function buildFieldSnippet(label, fieldText, tokens) {
    if (!fieldText) return '';
    const lower = fieldText.toLowerCase();
    const matchedToken = tokens.find((t) => lower.includes(t));
    if (!matchedToken) return '';

    const idx = lower.indexOf(matchedToken);
    const start = Math.max(0, idx - 25);
    const end = Math.min(fieldText.length, idx + matchedToken.length + 45);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < fieldText.length ? '…' : '';
    return `${label}: ${prefix}${fieldText.slice(start, end).trim()}${suffix}`;
}

function getMatchSnippet(entry, tokens) {
    if (entry.author && tokens.some((t) => entry.author.toLowerCase().includes(t))) {
        return `Автор: ${entry.author}`;
    }
    const textSnippet = buildFieldSnippet('Описание', entry.text, tokens);
    if (textSnippet) return textSnippet;

    const ecoSnippet = buildFieldSnippet('Места обитания', entry.eco, tokens);
    if (ecoSnippet) return ecoSnippet;

    const spreadSnippet = buildFieldSnippet('Ареал', entry.spreadGeneral, tokens);
    if (spreadSnippet) return spreadSnippet;

    return '';
}

export function searchLocalOxytropis(rawQuery) {
    const q = (rawQuery || '').trim().toLowerCase();
    if (!q) return [];

    const cleanQ = q.replace(/^oxytropis\s+/, '');
    const tokens = cleanQ.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return [];

    const matches = [];

    for (const [latinName, entry] of Object.entries(LOCAL_DESCRIPTIONS)) {
        const shortLatin = latinName.replace(/^Oxytropis\s+/i, '');
        const firstSentence = (entry.text || '').split('.')[0].trim();
        const commonName = /^остролодочник\b/i.test(firstSentence) ? firstSentence : '';

        // Поиск строго по полям: название Oxytropis, автор, описание (text), места обитания (eco), ареал (spreadGeneral)
        const searchableBlob = [
            latinName,
            entry.author,
            entry.text,
            entry.eco,
            entry.spreadGeneral,
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

        if (!tokens.every((token) => searchableBlob.includes(token))) continue;

        let rank = 3;
        if (shortLatin.toLowerCase().startsWith(cleanQ) || commonName.toLowerCase().includes(cleanQ)) {
            rank = 1;
        } else if ((entry.author || '').toLowerCase().includes(cleanQ)) {
            rank = 2;
        }

        matches.push({
            rank,
            taxon: {
                id: `local-${latinName.toLowerCase().replace(/\s+/g, '-')}`,
                name: latinName,
                author: entry.author || '',
                preferred_common_name: commonName,
                wikipedia_summary: entry.text,
                default_photo: buildLocalPhoto(entry),
                isLocalOnly: true,
                localData: entry,
                matchSnippet: getMatchSnippet(entry, tokens),
            },
        });
    }

    return matches
        .sort((a, b) => a.rank - b.rank || a.taxon.name.localeCompare(b.taxon.name))
        .map((m) => m.taxon);
}

export async function fetchAnyOxytropisDescription(plant, signal) {
    if (!plant) return null;

    const cleanName = normalizeTaxonName(plant.name);
    const local = getLocalDescription(plant.name);

    if (local) {
        return {
            author: local.author || '',
            text: local.text,
            source: local.source,
            eco: local.eco,
            spreadGeneral: local.spreadGeneral,
            image: local.image || '',
            imageCaption: local.imageCaption || '',
            default_photo: buildLocalPhoto(local),
            url: '',
        };
    }

    const descCacheKey = `full_desc_${(cleanName || plant.name || '').toLowerCase()}`;
    const cachedDesc = getCachedResponse(descCacheKey);
    if (cachedDesc) {
        return cachedDesc;
    }

    const authorPromise = fetchTaxonAuthor(cleanName, signal);
    const inatSummary = stripHtmlTags(plant.wikipedia_summary);

    if (inatSummary && plant.wikipedia_url) {
        const isRuWiki = plant.wikipedia_url.includes('ru.wikipedia.org');
        const parsed = parseWikipediaUrl(plant.wikipedia_url);
        const [spread, author] = await Promise.all([
            parsed ? fetchWikipediaDistribution(parsed.lang, parsed.title, signal) : '',
            authorPromise,
        ]);

        const result = {
            author,
            text: inatSummary,
            source: isRuWiki ? 'Википедия (на русском языке)' : 'Wikipedia (на английском языке)',
            url: plant.wikipedia_url,
            spreadGeneral: spread,
        };
        setCachedResponse(descCacheKey, result);
        return result;
    }

    const ruCandidates = [plant.preferred_common_name, cleanName].filter(Boolean);
    for (const title of ruCandidates) {
        const summary = await fetchWikipediaSummary('ru', title, signal);
        if (summary) {
            const [spread, author] = await Promise.all([
                fetchWikipediaDistribution('ru', title, signal),
                authorPromise,
            ]);
            const result = {
                author,
                text: summary.text,
                source: 'Википедия (на русском языке)',
                url: summary.url,
                spreadGeneral: spread,
            };
            setCachedResponse(descCacheKey, result);
            return result;
        }
    }

    if (cleanName) {
        const enSummary = await fetchWikipediaSummary('en', cleanName, signal);
        if (enSummary) {
            const [enSpread, author] = await Promise.all([
                fetchWikipediaDistribution('en', cleanName, signal),
                authorPromise,
            ]);
            const result = {
                author,
                text: enSummary.text,
                source: 'Wikipedia (на английском языке)',
                url: enSummary.url,
                spreadGeneral: enSpread,
            };
            setCachedResponse(descCacheKey, result);
            return result;
        }
    }

    const fallbackAuthor = await authorPromise;
    const fallbackResult = fallbackAuthor
        ? { author: fallbackAuthor, text: '', source: '', eco: '', spreadGeneral: '', url: '' }
        : null;

    if (fallbackResult) {
        setCachedResponse(descCacheKey, fallbackResult);
    }
    return fallbackResult;
}
