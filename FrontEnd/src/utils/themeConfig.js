export const daisyThemes = [
    {
        id: "dark",
        label: "Dark (Charcoal)",
        mode: "dark",
        description: "Minimalist dark gray (#1c1c1c) with emerald accents",
        colors: {
            primary: "#10b981",
            secondary: "#6366f1",
            accent: "#14b8a6",
            neutral: "#282828",
            base100: "#1c1c1c",
            base200: "#242424",
            base300: "#2e2e2e",
            success: "#10b981"
        }
    },
    {
        id: "light",
        label: "Light (White)",
        mode: "light",
        description: "Pure clean white with crisp emerald accents",
        colors: {
            primary: "#10b981",
            secondary: "#4f46e5",
            accent: "#0d9488",
            neutral: "#f3f4f6",
            base100: "#ffffff",
            base200: "#f9fafb",
            base300: "#e5e7eb",
            success: "#10b981"
        }
    }
];

export const defaultTheme = "dark";

export function getThemeById(themeId) {
    return daisyThemes.find((theme) => theme.id === themeId) || daisyThemes[0];
}

export function getMonacoThemeName(themeId) {
    const theme = getThemeById(themeId);
    return theme.mode === "dark" ? "vs-dark" : "vs";
}
