import { useState, useEffect } from 'react';
import './ScrollToTopButton.css';

export const ScrollToTopButton = ({ threshold = 300 }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const toggleVisibility = () => {
            if (window.scrollY > threshold) {
                setIsVisible(true);
            } else {
                setIsVisible(false);
            }
        };

        window.addEventListener('scroll', toggleVisibility, { passive: true });
        return () => window.removeEventListener('scroll', toggleVisibility);
    }, [threshold]);

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth',
        });
    };

    return (
        <button
            type="button"
            onClick={scrollToTop}
            aria-label="Вернуться наверх"
            title="Наверх"
            className={`scroll-to-top ${isVisible ? 'scroll-to-top--visible' : ''}`}
        >
            ↑
        </button>
    );
};
