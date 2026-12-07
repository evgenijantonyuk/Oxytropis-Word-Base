import { getLocalDescription } from '../data/oxytropisDescriptions.js';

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
                <h3>{plant.preferred_common_name || plant.name}</h3>
                <p className="latin">{plant.name}</p>

                {localEntry && (
                    <span className="local-source-tag">Научное описание</span>
                )}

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
