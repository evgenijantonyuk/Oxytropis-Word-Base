import { useState, useEffect, useCallback } from 'react';
import { fetchOxytropisList } from './api/inaturalistApi';
import SearchAutocomplete from './components/SearchAutocomplete';
import PlantCard from './components/PlantCard';
import PlantModal from './components/PlantModal';
import { ScrollToTopButton } from './components/ScrollToTopButton/ScrollToTopButton.jsx';
import './App.css';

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

  const executeSearch = useCallback(async (query, signal) => {
    const trimmed = query.trim();
    setLoading(true);
    setError(null);
    setPage(1);
    setActiveSpecies(trimmed);

    try {
      const result = await fetchOxytropisList(trimmed, 1, signal);
      setPlants(result.results || []);
      setTotalResults(result.total_results || 0);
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

  // Первичная загрузка списка при монтировании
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

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    setError(null);

    try {
      const result = await fetchOxytropisList(activeSpecies, nextPage);
      const newItems = result.results || [];

      setPlants((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const uniqueNew = newItems.filter((item) => !existingIds.has(item.id));
        return [...prev, ...uniqueNew];
      });
      setPage(nextPage);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const visiblePlants = onlyWithPhotos
      ? plants.filter((plant) => Boolean(plant.default_photo?.medium_url))
      : plants;

  const hasMore = plants.length < totalResults;

  return (
      <div className="container">
        <h1>🌿 Род Oxytropis (Остролодочник)</h1>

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
                  onSelect={setSelectedPlant}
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
