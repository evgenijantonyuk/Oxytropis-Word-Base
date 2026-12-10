import { useState, useEffect, useRef } from 'react';
import { fetchOxytropisSuggestions } from '../../api/inaturalistApi.js';
import { searchLocalOxytropis } from '../../data/oxytropisDescriptions.js';
import './SearchAutocomplete.css';

export default function SearchAutocomplete({
                                               value,
                                               onChange,
                                               onSubmit,
                                               onSelectSuggestion,
                                               onClear,
                                               loading,
                                           }) {
    const [suggestions, setSuggestions] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [isMobile, setIsMobile] = useState(
        () => window.matchMedia('(max-width: 620px)').matches
    );

    const wrapperRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(max-width: 620px)');
        const handleChange = (e) => setIsMobile(e.matches);

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Гибридный поиск подсказок: мгновенно по локальной базе + из сети iNaturalist
    useEffect(() => {
        const trimmed = value.trim();
        if (!trimmed) {
            setSuggestions([]);
            setIsOpen(false);
            setHighlightedIndex(-1);
            return;
        }

        const localMatches = searchLocalOxytropis(trimmed);
        if (localMatches.length > 0) {
            setSuggestions(localMatches.slice(0, 15));
            setIsOpen(true);
            setHighlightedIndex(-1);
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const remoteResults = await fetchOxytropisSuggestions(
                    trimmed,
                    controller.signal
                );

                const seen = new Set();
                const merged = [];

                for (const item of [...localMatches, ...remoteResults]) {
                    const key = item.name.trim().split(/\s+/).slice(0, 2).join(' ').toLowerCase();
                    if (seen.has(key)) continue;
                    seen.add(key);
                    merged.push(item);
                }

                setSuggestions(merged.slice(0, 15));
                setIsOpen(merged.length > 0);
                setHighlightedIndex(-1);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    console.error('Ошибка загрузки подсказок:', err);
                }
            }
        }, 300);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [value]);

    const handleInputChange = (e) => {
        const cleaned = e.target.value.replace(/^oxytropis\s*/i, '');
        onChange(cleaned);
    };

    const handleSelect = (plant) => {
        const shortName = plant.name.replace(/^Oxytropis\s+/i, '');
        setIsOpen(false);
        setHighlightedIndex(-1);
        onSelectSuggestion(shortName);
    };

    const handleClearClick = () => {
        setSuggestions([]);
        setIsOpen(false);
        setHighlightedIndex(-1);
        onClear();
        inputRef.current?.focus();
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        setIsOpen(false);
        if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
            handleSelect(suggestions[highlightedIndex]);
        } else {
            onSubmit();
        }
    };

    const handleKeyDown = (e) => {
        if (!isOpen || suggestions.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightedIndex((prev) =>
                prev < suggestions.length - 1 ? prev + 1 : 0
            );
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightedIndex((prev) =>
                prev > 0 ? prev - 1 : suggestions.length - 1
            );
        } else if (e.key === 'Escape') {
            setIsOpen(false);
            setHighlightedIndex(-1);
        }
    };

    const placeholderText = isMobile
        ? 'вид, автор, ареал...'
        : 'вид, автор, ареал (например: pilosa, Bunge, Алтай, степь)...';

    return (
        <form onSubmit={handleFormSubmit} className="search-form">
            <div className="search-autocomplete-wrapper" ref={wrapperRef}>
                <div className="genus-input-group">
                    <span className="genus-prefix">Oxytropis</span>
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder={placeholderText}
                        value={value}
                        onChange={handleInputChange}
                        onFocus={() => suggestions.length > 0 && setIsOpen(true)}
                        onKeyDown={handleKeyDown}
                        autoComplete="off"
                    />
                    {value && (
                        <button
                            type="button"
                            className="clear-input-btn"
                            onClick={handleClearClick}
                            aria-label="Очистить поиск"
                            title="Очистить"
                        >
                            ✕
                        </button>
                    )}
                </div>

                {isOpen && suggestions.length > 0 && (
                    <ul className="suggestions-dropdown" role="listbox">
                        {suggestions.map((item, idx) => {
                            const shortLatin = item.name.replace(/^Oxytropis\s+/i, '');
                            const thumb = item.default_photo?.square_url;
                            const isHighlighted = idx === highlightedIndex;

                            return (
                                <li
                                    key={item.id}
                                    role="option"
                                    aria-selected={isHighlighted}
                                    className={`suggestion-item ${isHighlighted ? 'highlighted' : ''}`}
                                    onMouseEnter={() => setHighlightedIndex(idx)}
                                    onClick={() => handleSelect(item)}
                                >
                                    <div className="suggestion-left">
                                        {thumb ? (
                                            <img src={thumb} alt="" className="suggestion-thumb" />
                                        ) : (
                                            <span className="suggestion-thumb-placeholder">🌿</span>
                                        )}
                                        <div>
                                            <span className="suggestion-latin">
                                                Oxytropis <strong>{shortLatin}</strong>
                                                {item.author && (
                                                    <span style={{ fontStyle: 'normal', opacity: 0.8 }}>
                                                        {' '}
                                                        {item.author}
                                                    </span>
                                                )}
                                            </span>
                                            {item.matchSnippet && (
                                                <div
                                                    style={{
                                                        fontSize: '0.78em',
                                                        opacity: 0.75,
                                                        marginTop: '2px',
                                                    }}
                                                >
                                                    {item.matchSnippet}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {item.preferred_common_name && (
                                        <span className="suggestion-ru">
                                            {item.preferred_common_name}
                                        </span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <button type="submit" disabled={loading}>
                {loading ? 'Поиск...' : 'Найти'}
            </button>
        </form>
    );
}
