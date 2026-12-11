import { useState, useEffect } from 'react';

export function useLocalStorage(key, initialValue) {
    // Ленивая инициализация: читаем данные из localStorage только при первом рендере
    const [storedValue, setStoredValue] = useState(() => {
        try {
            const item = window.localStorage.getItem(key);
            return item ? JSON.parse(item) : initialValue;
        } catch (error) {
            console.error(`Ошибка чтения ключа "${key}" из localStorage:`, error);
            return initialValue;
        }
    });

    // Автоматическая запись при каждом изменении состояния
    useEffect(() => {
        try {
            window.localStorage.setItem(key, JSON.stringify(storedValue));
        } catch (error) {
            console.error(`Ошибка записи ключа "${key}" в localStorage:`, error);
        }
    }, [key, storedValue]);

    return [storedValue, setStoredValue];
}
