import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchOxytropisList } from './api/inaturalistApi';
import {
  searchLocalOxytropis,
  getAllLocalOxytropis,
} from './data/oxytropisDescriptions.js';
import { getCachedResponse, setCachedResponse } from './utils/apiCache.js';
import SearchAutocomplete from './components/SearchAutocomplete/SearchAutocomplete.jsx';
import PlantCard from './components/PlantCard/PlantCard.jsx';
import PlantModal from './components/PlantModal/PlantModal.jsx';
import { ScrollToTopButton } from './components/ScrollToTopButton/ScrollToTopButton.jsx';
import './App.css';
import {Introduction} from './components/Introduction/Introduction.jsx'

function normalizeLatinKey(name) {
  return (name || '').trim().split(/\s+/).slice(0, 2).join(' ').toLowerCase();
}

const LOCAL_PHOTO_SPECIES = new Set([
  'oxytropis qinghaiensis',
  'oxytropis melanocalyx',
]);

export default function App() {
  const [speciesInput, setSpeciesInput] = useState('');
  const [activeSpecies, setActiveSpecies] = useState('');
  const [plants, setPlants] = useState([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [onlyWithPhotos, setOnlyWithPhotos] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [selectedPlant, setSelectedPlant] = useState(null);

  const uniqueLocalRef = useRef([]);
  const localAppendedRef = useRef(false);

  const executeSearch = useCallback(async (query, signal) => {
    const trimmed = query.trim();
    setLoading(true);
    setError(null);
    setPage(1);
    setActiveSpecies(trimmed);
    localAppendedRef.current = false;

    try {
      // 1. Поиск в сети iNaturalist (автоматически берётся из localStorage, если запрос уже был)
      const result = await fetchOxytropisList(trimmed, 1, signal);
      const remoteResults = result.results || [];
      const remoteTotal = result.total_results || 0;

      // Сохраняем каждый полученный таксон по нормализованному имени в кэш для быстрой гидратации
      remoteResults.forEach((item) => {
        const key = normalizeLatinKey(item.name);
        if (key) {
          setCachedResponse(`taxon_name_${key}`, item);
        }
      });

      // 2. Режим общего каталога
      if (!trimmed) {
        const allLocal = getAllLocalOxytropis();
        const firstPageKeys = new Set(
            remoteResults.map((p) => normalizeLatinKey(p.name))
        );

        const missingInFirstPage = allLocal.filter(
            (item) => !firstPageKeys.has(normalizeLatinKey(item.name))
        );

        uniqueLocalRef.current = missingInFirstPage;

        if (remoteResults.length >= remoteTotal && missingInFirstPage.length > 0) {
          setPlants([...remoteResults, ...missingInFirstPage]);
          localAppendedRef.current = true;
        } else {
          setPlants(remoteResults);
        }

        setTotalResults(remoteTotal + missingInFirstPage.length);
        return;
      }

      // 3. Режим поиска по строке
      const localMatches = searchLocalOxytropis(trimmed);
      const remoteKeys = new Set(
          remoteResults.map((p) => normalizeLatinKey(p.name))
      );
      const missingLocal = localMatches.filter(
          (p) => !remoteKeys.has(normalizeLatinKey(p.name))
      );

      let hydratedLocal = [];
      if (missingLocal.length > 0) {
        hydratedLocal = await Promise.all(
            missingLocal.slice(0, 6).map(async (localItem) => {
              const normKey = normalizeLatinKey(localItem.name);
              // Проверяем точечный кэш перед отправкой запроса
              const cachedTaxon = getCachedResponse(`taxon_name_${normKey}`);
              if (cachedTaxon) {
                return cachedTaxon;
              }

              try {
                const shortEpithet = localItem.name.replace(/^Oxytropis\s+/i, '');
                const res = await fetchOxytropisList(shortEpithet, 1, signal);
                const exact = (res.results || []).find(
                    (r) => normalizeLatinKey(r.name) === normKey
                );
                if (exact) {
                  setCachedResponse(`taxon_name_${normKey}`, exact);
                  return exact;
                }
                return localItem;
              } catch {
                return localItem;
              }
            })
        );
      }

      const seen = new Set();
      const merged = [];
      for (const item of [...remoteResults, ...hydratedLocal]) {
        const key = normalizeLatinKey(item.name);
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }

      setPlants(merged);
      setTotalResults(Math.max(remoteTotal, merged.length));
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    executeSearch('', controller.signal);
    return () => controller.abort();
  }, [executeSearch]);

  const handleClearSearch = () => {
    setSpeciesInput('');
    if (activeSpecies.trim()) {
      executeSearch('');
    }
  };

  const handleSelectSuggestion = (shortName) => {
    setSpeciesInput(shortName);
    executeSearch(shortName);
  };

  const handleSelectPlant = useCallback((plant) => {
    // Если у карточки уже есть полные данные (например, фото галереи или статистика), кэшируем их по id
    if (plant?.id && !String(plant.id).startsWith('local-')) {
      const existingDetail = getCachedResponse(`taxon_detail_${plant.id}`);
      if (existingDetail) {
        setSelectedPlant({ ...plant, ...existingDetail });
        return;
      }
    }
    setSelectedPlant(plant);
  }, []);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    setError(null);

    try {
      const result = await fetchOxytropisList(activeSpecies, nextPage);
      const newItems = result.results || [];
      const remoteTotal = result.total_results || 0;

      newItems.forEach((item) => {
        const key = normalizeLatinKey(item.name);
        if (key) {
          setCachedResponse(`taxon_name_${key}`, item);
        }
      });

      setPlants((prev) => {
        const existingKeys = new Set(
            prev.map((item) => normalizeLatinKey(item.name))
        );
        const uniqueNew = newItems.filter(
            (item) => !existingKeys.has(normalizeLatinKey(item.name))
        );
        const updated = [...prev, ...uniqueNew];

        const updatedKeys = new Set(
            updated.map((item) => normalizeLatinKey(item.name))
        );
        const remainingLocal = uniqueLocalRef.current.filter(
            (item) => !updatedKeys.has(normalizeLatinKey(item.name))
        );

        if (!activeSpecies.trim()) {
          setTotalResults(remoteTotal + remainingLocal.length);
        }

        if (
            !activeSpecies.trim() &&
            !localAppendedRef.current &&
            (newItems.length === 0 || updated.length >= remoteTotal)
        ) {
          localAppendedRef.current = true;
          return [...updated, ...remainingLocal];
        }

        return updated;
      });
      setPage(nextPage);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const visiblePlants = onlyWithPhotos
      ? plants.filter(
          (plant) =>
              Boolean(plant.default_photo?.medium_url) ||
              LOCAL_PHOTO_SPECIES.has(normalizeLatinKey(plant.name))
      )
      : plants;

  const hasMore = plants.length < totalResults;

  return (
      <div className="container">
        <h1>🌿 Род Oxytropis DC (Остролодочник)</h1>

        <Introduction />

        <SearchAutocomplete
            value={speciesInput}
            onChange={setSpeciesInput}
            onSubmit={() => executeSearch(speciesInput)}
            onSelectSuggestion={handleSelectSuggestion}
            onClear={handleClearSearch}
            loading={loading}
        />

        <div className="toolbar">
          {!loading && totalResults > 0 ? (
              <p className="results-counter">
                Показано {visiblePlants.length} из{' '}
                {totalResults.toLocaleString('ru-RU')} видов рода Oxytropis
              </p>
          ) : (
              <span />
          )}

          <label className="photo-filter-label">
            <input
                type="checkbox"
                checked={onlyWithPhotos}
                onChange={(e) => setOnlyWithPhotos(e.target.checked)}
            />
            <span>Только с фото</span>
          </label>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="grid">
          {visiblePlants.map((plant) => (
              <PlantCard
                  key={plant.id}
                  plant={plant}
                  onSelect={handleSelectPlant}
              />
          ))}
        </div>

        {!loading && visiblePlants.length === 0 && (
            <p>
              {onlyWithPhotos && plants.length > 0
                  ? 'На текущей странице нет видов с фотографиями. Нажмите «Загрузить ещё» или снимите фильтр.'
                  : 'Виды рода Oxytropis не найдены.'}
            </p>
        )}

        {!loading && hasMore && (
            <div className="load-more-wrapper">
              <button
                  className="load-more-btn"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
              >
                {loadingMore ? 'Загрузка...' : 'Загрузить ещё'}
              </button>
            </div>
        )}

        <PlantModal
            plant={selectedPlant}
            onClose={() => setSelectedPlant(null)}
        />
        <ScrollToTopButton threshold={400} />
      </div>
  );
}
