export function parseWikipediaUrl(url) {
    if (!url) return null;
    try {
        const u = new URL(url);
        const match = u.pathname.match(/\/wiki\/(.+)/);
        if (!match) return null;
        return {
            lang: u.hostname.split('.')[0],
            title: decodeURIComponent(match[1]).replace(/_/g, ' '),
        };
    } catch {
        return null;
    }
}

function extractDistributionFromText(text) {
    if (!text) return '';
    const wantedTitles = new Set([
        'распространение', 'ареал', 'распространение и экология',
        'экология и распространение', 'географическое распространение',
        'распространение и среда обитания', 'distribution', 'range',
        'habitat', 'habitat and distribution', 'distribution and habitat',
        'ecology', 'ecology and distribution', 'geographic range',
    ]);

    const regex = /(?:^|\n)==\s*([^=\n]+?)\s*==\s*\n([\s\S]*?)(?=\n==\s|$)/g;
    let match;

    while ((match = regex.exec(text)) !== null) {
        const title = match[1].trim().toLowerCase();
        if (!wantedTitles.has(title)) continue;

        const sectionText = match[2]
            .replace(/\[\d+\]/g, '')
            .replace(/\n+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        if (sectionText) return sectionText.slice(0, 1200);
    }
    return '';
}

export async function fetchWikipediaDistribution(lang, title) {
    if (!title) return '';
    const encodedTitle = encodeURIComponent(title.replace(/\s+/g, '_'));
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&titles=${encodedTitle}&format=json&origin=*&redirects=1`;

    try {
        const response = await fetch(url);
        if (!response.ok) return '';
        const data = await response.json();
        const pages = data?.query?.pages;
        if (!pages) return '';
        const page = Object.values(pages)[0];
        return page?.extract ? extractDistributionFromText(page.extract) : '';
    } catch {
        return '';
    }
}

export async function fetchWikipediaSummary(lang, title) {
    if (!title) return null;
    const encodedTitle = encodeURIComponent(title.replace(/\s+/g, '_'));
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`;

    try {
        const response = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!response.ok) return null;
        const data = await response.json();
        if (data.type === 'standard' && data.extract) {
            return {
                text: data.extract.trim(),
                url: data.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodedTitle}`,
            };
        }
        return null;
    } catch {
        return null;
    }
}
