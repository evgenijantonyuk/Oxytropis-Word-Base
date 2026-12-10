export function normalizeTaxonName(name) {
    if (!name || typeof name !== 'string') return '';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2 ? `${parts[0]} ${parts[1]}` : parts[0] || '';
}

export function stripHtmlTags(html) {
    if (!html) return '';
    return html.replace(/<[^>]*>?/gm, '').trim();
}

export function buildLocalPhoto(entry) {
    if (!entry?.image) return null;
    return {
        medium_url: entry.image,
        url: entry.image,
        original_url: entry.image,
        attribution: entry.imageCaption || '',
    };
}
