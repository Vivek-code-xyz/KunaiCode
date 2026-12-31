import { createContext, useContext, useLayoutEffect, useState } from "react";
import {
    daisyThemes,
    defaultTheme,
    getThemeById
} from "../utils/themeConfig";

const ThemeContext = createContext(null);

function getStoredValue(key, fallback) {
    if (typeof window === "undefined") {
        return fallback;
    }

    const stored = window.localStorage.getItem(key);
    if (stored === "light" || stored === "dark") {
        return stored;
    }
    return fallback;
}

export function ThemeProvider({ children }) {
    const [theme, setThemeState] = useState(() => getStoredValue("site-theme", defaultTheme));

    const setTheme = (newTheme) => {
        const validTheme = newTheme === "light" ? "light" : "dark";
        setThemeState(validTheme);
    };

    const toggleTheme = () => {
        setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
    };

    const activeTheme = getThemeById(theme);
    const isDark = activeTheme.mode === "dark";

    useLayoutEffect(() => {
        const root = document.documentElement;
        const body = document.body;

        root.setAttribute("data-theme", activeTheme.id);
        body.setAttribute("data-theme", activeTheme.id);
        root.setAttribute("data-app-theme", activeTheme.id);
        root.style.colorScheme = activeTheme.mode;

        if (isDark) {
            root.classList.add("dark");
            root.classList.remove("light");
        } else {
            root.classList.add("light");
            root.classList.remove("dark");
        }

        window.localStorage.setItem("site-theme", activeTheme.id);
    }, [activeTheme, isDark]);

    return (
        <ThemeContext.Provider
            value={{
                theme,
                setTheme,
                toggleTheme,
                isDark,
                activeTheme,
                allThemes: daisyThemes
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error("useTheme must be used inside ThemeProvider");
    }

    return context;
}
