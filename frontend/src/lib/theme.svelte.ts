const THEME_KEY = 'texas_ai_theme';

class ThemeStore {
	isDark = $state(false);

	init() {
		if (typeof document === 'undefined') return;
		this.isDark = document.documentElement.classList.contains('dark');
	}

	toggle() {
		if (typeof document === 'undefined') return;
		this.isDark = !this.isDark;
		document.documentElement.classList.toggle('dark', this.isDark);
		try {
			localStorage.setItem(THEME_KEY, this.isDark ? 'dark' : 'light');
		} catch {
			// ignore storage errors
		}
	}
}

export const theme = new ThemeStore();
