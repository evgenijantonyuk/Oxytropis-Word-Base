import { useState, useEffect } from 'react';
import {
    getLocalDescription,
    fetchTaxonAuthor,
} from '../data/oxytropisDescriptions.js';

function stripHtml(html) {
    if (!html) return '';
    return html.replace(/<[^>]*>?/gm, '');
}

export default function PlantCard({ plant, onSelect }) {
    const imageUrl = plant.default_photo?.medium_url;
    const localEntry = getLocalDescription(plant.name);
    const description = localEntry
        ? localEntry.text
        : stripHtml(plant.wikipedia_summary);

    const [author, setAuthor] = useState(localEntry?.author || plant.author || '');

    useEffect(() => {
        if (localEntry?.author) {
            setAuthor(localEntry.author);
            return;
        }
        if (plant.author) {
            setAuthor(plant.author);
            return;
        }

        const controller = new AbortController();
        fetchTaxonAuthor(plant.name, controller.signal).then((fetchedAuthor) => {
            if (fetchedAuthor) {
                setAuthor(fetchedAuthor);
            }
        });

        return () => controller.abort();
    }, [plant.name, plant.author, localEntry]);

    return (
        <div className="card clickable" onClick={() => onSelect(plant)}>
            {imageUrl ? (
                <img
                    src={imageUrl}
                    alt={plant.name}
                    onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextElementSibling) {
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                        }
                    }}
                />
            ) : null}

            <div
                className="no-image"
                style={{ display: imageUrl ? 'none' : 'flex' }}
            >
                Нет фото
            </div>

            <div className="card-body">
                <h3 className="latin">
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
                </h3>

                {description && <p className="description">{description}</p>}

                <div className="card-footer">
                    <button
                        type="button"
                        className="desc-btn"
                        onClick={(e) => {
                            e.stopPropagation();
                            onSelect(plant);
                        }}
                    >
                        Описание
                    </button>
                </div>
            </div>
        </div>
    );
}
