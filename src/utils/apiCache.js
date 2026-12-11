const APP_BASE_PREFIX = 'oxytropis_inat_cache_';
const CACHE_VERSION = 'v3';
const CACHE_PREFIX = `${APP_BASE_PREFIX}${CACHE_VERSION}_`;
const DEFAULT_TTL = 1000 * 60 * 60 * 24; // 24 часа

// Автоматически удаляем записи от предыдущих версий кэша (например, v1, v2)
function cleanupOldCacheVersions() {
    try {
        Object.keys(window.localStorage).forEach((storageKey) => {
            if (
                storageKey.startsWith(APP_BASE_PREFIX) &&
                !storageKey.startsWith(CACHE_PREFIX)
            ) {
                window.localStorage.removeItem(storageKey);
            }
        });
    } catch (error) {
        console.warn('Ошибка очистки устаревших версий кэша:', error);
    }
}

cleanupOldCacheVersions();

export function getCachedResponse(key) {
    try {
        const raw = window.localStorage.getItem(CACHE_PREFIX + key);
        if (!raw) return null;

        const entry = JSON.parse(raw);
        if (Date.now() - entry.timestamp > entry.ttl) {
            window.localStorage.removeItem(CACHE_PREFIX + key);
            return null;
        }

        return entry.data;
    } catch (error) {
        console.warn('Ошибка чтения из localStorage:', error);
        return null;
    }
}

export function setCachedResponse(key, data, ttl = DEFAULT_TTL) {
    const payload = JSON.stringify({
        timestamp: Date.now(),
        ttl,
        data,
    });

    try {
        window.localStorage.setItem(CACHE_PREFIX + key, payload);
    } catch (error) {
        // Если localStorage переполнен (QuotaExceededError), очищаем кэш приложения и пробуем снова
        if (error.name === 'QuotaExceededError' || error.code === 22) {
            clearAppCache();
            try {
                window.localStorage.setItem(CACHE_PREFIX + key, payload);
            } catch {
                console.warn('Не удалось записать данные в localStorage после очистки.');
            }
        }
    }
}

export function clearAppCache() {
    try {
        Object.keys(window.localStorage).forEach((storageKey) => {
            if (storageKey.startsWith(APP_BASE_PREFIX)) {
                window.localStorage.removeItem(storageKey);
            }
        });
    } catch (error) {
        console.warn('Ошибка очистки кэша:', error);
    }
}
