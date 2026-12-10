import { useState, useEffect } from 'react';
import { fetchAnyOxytropisDescription } from '../services/oxytropisService';

export function usePlantDescription(plant) {
    const [description, setDescription] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!plant) {
            setDescription(null);
            return;
        }

        let isMounted = true;
        setLoading(true);

        fetchAnyOxytropisDescription(plant)
            .then((data) => {
                if (isMounted) setDescription(data);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [plant]);

    return { description, loading };
}
