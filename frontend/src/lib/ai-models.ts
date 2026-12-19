export interface CloudModelPreset {
	value: string;
	label: string;
	baseUrl: string;
}

export const OLLAMA_PRESETS = [
	{ value: 'llama3.2', label: 'llama3.2 (3B • Default Fast)' },
	{ value: 'qwen2.5:3b', label: 'qwen2.5:3b (3B • Multilingual / 3.5GB)' },
	{ value: 'gemma3:4b', label: 'gemma3:4b (4B • Balanced / 5GB)' },
	{ value: 'qwen2.5:7b', label: 'qwen2.5:7b (7B • Best Reasoning / 16GB VPS)' }
];

export const CLOUD_PRESETS: CloudModelPreset[] = [
	{
		value: 'gemini-3.5-flash-lite',
		label: 'gemini-3.5-flash-lite (Gemini 3.5 • Fast & Free Tier)',
		baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai'
	},
	{
		value: 'gemini-3.5-flash',
		label: 'gemini-3.5-flash (Gemini 3.5 • Balanced)',
		baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai'
	},
	{
		value: 'gpt-4o-mini',
		label: 'gpt-4o-mini (OpenAI • Fast & Reliable)',
		baseUrl: 'https://api.openai.com/v1'
	},
	{
		value: 'gpt-4o',
		label: 'gpt-4o (OpenAI • Flagship)',
		baseUrl: 'https://api.openai.com/v1'
	},
	{
		value: 'llama-3.3-70b-versatile',
		label: 'llama-3.3-70b-versatile (Groq • Ultra Fast)',
		baseUrl: 'https://api.groq.com/openai/v1'
	}
];

export const EMBEDDING_PRESETS = [
	{ value: 'nomic-embed-text', label: 'nomic-embed-text (768d • English)' },
	{ value: 'embeddinggemma', label: 'embeddinggemma (768d • 100+ Languages)' }
];

export function resolveCloudPresetBaseUrl(modelVal: string, currentUrl: string | null | undefined): string | null {
	const preset = CLOUD_PRESETS.find((p) => p.value === modelVal);
	if (!preset) return currentUrl ?? null;
	const cur = (currentUrl || '').trim();
	const isPresetUrl =
		!cur || CLOUD_PRESETS.some((p) => p.baseUrl.toLowerCase() === cur.toLowerCase());
	return isPresetUrl ? preset.baseUrl : cur;
}
