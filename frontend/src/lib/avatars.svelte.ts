export type AvatarId =
	| 'astronaut'
	| 'bot'
	| 'fox'
	| 'cat'
	| 'ninja'
	| 'panda'
	| 'wizard'
	| 'bear';

export interface AvatarOption {
	id: AvatarId;
	label: string;
	bg: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
	{ id: 'bot', label: 'AI Bot', bg: 'from-emerald-400/30 to-teal-500/30' },
	{ id: 'astronaut', label: 'Explorer', bg: 'from-sky-400/30 to-blue-500/30' },
	{ id: 'fox', label: 'Clever Fox', bg: 'from-amber-400/30 to-orange-500/30' },
	{ id: 'cat', label: 'Cool Cat', bg: 'from-violet-400/30 to-purple-500/30' },
	{ id: 'panda', label: 'Panda', bg: 'from-rose-400/30 to-pink-500/30' },
	{ id: 'bear', label: 'Aviator Bear', bg: 'from-cyan-400/30 to-sky-500/30' },
	{ id: 'ninja', label: 'Cyber Ninja', bg: 'from-indigo-400/30 to-slate-500/30' },
	{ id: 'wizard', label: 'Tech Wizard', bg: 'from-blue-400/30 to-indigo-500/30' }
];

const STORAGE_PREFIX = 'texas_ai_avatar_';
const DEFAULT_AVATAR: AvatarId = 'bot';

class AvatarStore {
	selected = $state<AvatarId>(DEFAULT_AVATAR);

	loadForUser(userId?: string | null) {
		if (typeof localStorage === 'undefined') return;
		try {
			const key = `${STORAGE_PREFIX}${userId || 'default'}`;
			const saved = localStorage.getItem(key) as AvatarId | null;
			if (saved && AVATAR_OPTIONS.some((a) => a.id === saved)) {
				this.selected = saved;
				return;
			}
			// Fallback to generic key if set
			const fallback = localStorage.getItem(`${STORAGE_PREFIX}default`) as AvatarId | null;
			if (fallback && AVATAR_OPTIONS.some((a) => a.id === fallback)) {
				this.selected = fallback;
			}
		} catch {
			// ignore storage errors
		}
	}

	set(id: AvatarId, userId?: string | null) {
		this.selected = id;
		if (typeof localStorage === 'undefined') return;
		try {
			localStorage.setItem(`${STORAGE_PREFIX}${userId || 'default'}`, id);
			localStorage.setItem(`${STORAGE_PREFIX}default`, id);
		} catch {
			// ignore storage errors
		}
	}
}

export const avatarStore = new AvatarStore();
