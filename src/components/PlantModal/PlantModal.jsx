import './PlantModal.css';

import { useState, useEffect } from 'react';
import {
    getLocalDescription,
    fetchAnyOxytropisDescription,
    resolveBookSource,
} from '../../data/oxytropisDescriptions.js';
import { fetchTaxonPhotos } from '../../api/inaturalistApi';

const LOCAL_EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'];

function stripHtml(html) {
    if (!html) return '';
    return html.replace(/<[^>]*>?/gm, '');
}

export default function PlantModal({ plant, onClose }) {
    const [galleryPhotos, setGalleryPhotos] = useState([]);
    const [activePhotoIndex, setActivePhotoIndex] = useState(0);
    const [isPhotoZoomed, setIsPhotoZoomed] = useState(false);

    const [loadingDetails, setLoadingDetails] = useState(false);
    const [author, setAuthor] = useState('');
    const [description, setDescription] = useState('');
    const [sourceLabel, setSourceLabel] = useState('');
    const [wikiUrl, setWikiUrl] = useState('');
    const [eco, setEco] = useState('');
    const [spreadGeneral, setSpreadGeneral] = useState('');

    useEffect(() => {
        if (!plant) return;

        const controller = new AbortController();
        let ignore = false;

        setLoadingDetails(true);
        setActivePhotoIndex(0);
        setIsPhotoZoomed(false);

        const localEntry = getLocalDescription(plant.name);
        const initialRuSummary = stripHtml(plant.wikipedia_summary);

        if (localEntry) {
            setAuthor(localEntry.author || '');
            setDescription(localEntry.text);
            setSourceLabel(localEntry.source);
            setEco(localEntry.eco || '');
            setSpreadGeneral(localEntry.spreadGeneral || '');
        } else if (initialRuSummary) {
            setAuthor('');
            setDescription(initialRuSummary);
            setSourceLabel('Википедия (на русском языке)');
            setEco('');
            setSpreadGeneral('');
        } else {
            setAuthor('');
            setDescription('');
            setSourceLabel('');
            setEco('');
            setSpreadGeneral('');
        }

        setWikiUrl(plant.wikipedia_url || '');

        const baseUrl = import.meta.env.BASE_URL || '/';
        const cleanName = plant.name.trim().split(/\s+/).slice(0, 2).join('_');

        const initialApiPhoto = plant.default_photo
            ? [
                  {
                      id: plant.default_photo.id || 'default',
                      large:
                          plant.default_photo.large_url ||
                          plant.default_photo.medium_url,
                      thumb:
                          plant.default_photo.square_url ||
                          plant.default_photo.medium_url,
                  },
              ]
            : [];

        const findLocalImage = async () => {
            for (const ext of LOCAL_EXTENSIONS) {
                const candidateUrl = `${baseUrl}images/${cleanName}.${ext}`;
                const exists = await new Promise((resolve) => {
                    const img = new Image();
                    img.onload = () => resolve(true);
                    img.onerror = () => resolve(false);
                    img.src = candidateUrl;
                });
                if (exists) return candidateUrl;
            }
            return null;
        };

        setGalleryPhotos(initialApiPhoto);

        async function loadDetails() {
            try {
                const [localUrl, photos, descData] = await Promise.all([
                    findLocalImage(),
                    fetchTaxonPhotos(plant.id, controller.signal),
                    fetchAnyOxytropisDescription(plant, controller.signal),
                ]);

                if (ignore) return;

                const apiPhotos = photos.length > 0 ? photos : initialApiPhoto;
                const localPhotoList = localUrl
                    ? [{ id: 'local-photo', large: localUrl, thumb: localUrl }]
                    : [];

                setGalleryPhotos([...localPhotoList, ...apiPhotos]);

                if (descData) {
                    if (descData.author) setAuthor(descData.author);
                    if (descData.text) setDescription(descData.text);
                    if (descData.source) setSourceLabel(descData.source);
                    setEco(descData.eco || '');
                    setSpreadGeneral(descData.spreadGeneral || '');
                    if (descData.url) setWikiUrl(descData.url);
                }
            } catch {
                // При отмене или сетевой ошибке оставляем базовые данные
            } finally {
                if (!ignore) setLoadingDetails(false);
            }
        }

        loadDetails();

        return () => {
            ignore = true;
            controller.abort();
        };
    }, [plant]);

    useEffect(() => {
        if (!plant) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (isPhotoZoomed) {
                    setIsPhotoZoomed(false);
                } else {
                    onClose();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [plant, isPhotoZoomed, onClose]);

    if (!plant) return null;

    const currentPhoto = galleryPhotos[activePhotoIndex];
    const isArcticFlora = /арктическая флора ссср/i.test(sourceLabel);
    const bookSource = isArcticFlora ? null : resolveBookSource(sourceLabel);

    return (
        <>
            <div className="modal-overlay" onClick={onClose}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                    <button
                        className="modal-close"
                        onClick={onClose}
                        aria-label="Закрыть"
                    >
                        ✕
                    </button>

                    {currentPhoto ? (
                        <div className="gallery-wrapper">
                            <div
                                className="modal-image-container"
                                onClick={() => setIsPhotoZoomed(true)}
                                title="Нажмите, чтобы увеличить фото"
                            >
                                <img
                                    className="modal-image"
                                    src={currentPhoto.large}
                                    alt={plant.name}
                                />
                                <span className="zoom-hint">🔍 Увеличить</span>
                            </div>

                            {galleryPhotos.length > 1 && (
                                <div className="gallery-thumbs">
                                    {galleryPhotos.map((photo, index) => (
                                        <button
                                            key={photo.id}
                                            type="button"
                                            className={`thumb-btn ${
                                                index === activePhotoIndex ? 'active' : ''
                                            }`}
                                            onClick={() => {
                                                setActivePhotoIndex(index);
                                                setIsPhotoZoomed(false);
                                            }}
                                        >
                                            <img src={photo.thumb} alt={`Фото ${index + 1}`} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="modal-no-image">Фотография отсутствует</div>
                    )}

                    <div className="modal-body">
                        <h2 className="modal-latin">
                            {plant.name}
                            {author && (
                                <span
                                    className="taxon-author"
                                    style={{ fontStyle: 'normal', fontWeight: 'normal' }}
                                >
                                    {' '}
                                    {author}
                                </span>
                            )}
                        </h2>

                        {plant.extinct && (
                            <div className="modal-meta">
                                <span className="badge badge-danger">Вымерший вид</span>
                            </div>
                        )}

                        {sourceLabel && (
                            bookSource?.url ? (
                                <a
                                    href={bookSource.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="local-notice local-notice-link"
                                    title={bookSource.citation}
                                >
                                    📚 Источник: {sourceLabel}
                                </a>
                            ) : (
                                <span
                                    className="local-notice local-notice-static"
                                    title={bookSource?.citation || ''}
                                >
                                    📚 Источник: {sourceLabel}
                                </span>
                            )
                        )}

                        {loadingDetails && !description ? (
                            <p className="modal-description">Загрузка описания...</p>
                        ) : (
                            <p className="modal-description">
                                {description || 'Описание для этого вида пока отсутствует.'}
                            </p>
                        )}

                        {eco && (
                            <div className="modal-section">
                                <h4 className="modal-section-title">🌱 Местообитание</h4>
                                <p>{eco}</p>
                            </div>
                        )}

                        {spreadGeneral && (
                            <div className="modal-section">
                                <h4 className="modal-section-title">🗺 Распространение</h4>
                                <p>{spreadGeneral}</p>
                            </div>
                        )}

                        {wikiUrl && (
                            <a
                                href={wikiUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="wiki-link"
                            >
                                Перейти в Wikipedia →
                            </a>
                        )}
                    </div>
                </div>
            </div>

            {currentPhoto && isPhotoZoomed && (
                <div
                    className="lightbox-overlay"
                    onClick={() => setIsPhotoZoomed(false)}
                >
                    <button
                        className="lightbox-close"
                        onClick={() => setIsPhotoZoomed(false)}
                        aria-label="Свернуть фото"
                    >
                        ✕
                    </button>
                    <img
                        className="lightbox-image"
                        src={currentPhoto.large}
                        alt={plant.name}
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsPhotoZoomed(false);
                        }}
                    />
                    <span className="lightbox-caption">
                        {plant.name}
                        {author ? ` ${author}` : ''} — нажмите на фото или фон, чтобы уменьшить
                    </span>
                </div>
            )}
        </>
    );
}
