import { useState, useEffect, useRef } from 'react';
import { searchLocalOxytropis } from '../../services/oxytropisService.js';
import './SearchAutocomplete.css';

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, query }) {
    if (!text) return null;
    const cleanQ = (query || '').trim().replace(/^oxytropis\s+/i, '');
    const tokens = cleanQ.split(/\s+/).filter(Boolean);

    if (tokens.length === 0) return <>{text}</>;

    const regex = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
    const parts = String(text).split(regex);

    return (
        <>
            {parts.map((part, idx) =>
                tokens.some((t) => part.toLowerCase() === t.toLowerCase()) ? (
                    <mark key={idx} className="search-highlight">
                        {part}
                    </mark>
                ) : (
                    part
                )
            )}
        </>
    );
}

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

    // Поиск только по локальной базе Oxytropis: видовой эпитет, автор, описание, места обитания, ареал
    useEffect(() => {
        const trimmed = value.trim();
        if (!trimmed) {
            setSuggestions([]);
            setIsOpen(false);
            setHighlightedIndex(-1);
            return;
        }

        const localMatches = searchLocalOxytropis(trimmed);
        setSuggestions(localMatches.slice(0, 15));
        setIsOpen(localMatches.length > 0);
        setHighlightedIndex(-1);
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
        ? 'вид, автор, описание, ареал...'
        : 'вид, автор, описание, места обитания, ареал (например: pilosa, Bunge, Алтай, степь)...';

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
                                        <div className="suggestion-text-block">
                                            <span className="suggestion-latin">
                                                Oxytropis{' '}
                                                <strong>
                                                    <HighlightedText text={shortLatin} query={value} />
                                                </strong>
                                                {item.author && (
                                                    <span className="suggestion-author">
                                                        {' '}
                                                        <HighlightedText text={item.author} query={value} />
                                                    </span>
                                                )}
                                            </span>
                                            {item.matchSnippet && (
                                                <div className="suggestion-snippet">
                                                    <HighlightedText text={item.matchSnippet} query={value} />
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {item.preferred_common_name && (
                                        <span className="suggestion-ru">
                                            <HighlightedText
                                                text={item.preferred_common_name}
                                                query={value}
                                            />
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
