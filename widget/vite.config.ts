import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
	build: {
		lib: {
			entry: resolve(__dirname, 'src/widget.ts'),
			name: 'TexasAiChatWidget',
			fileName: () => 'widget.js',
			formats: ['iife']
		},
		outDir: 'dist',
		emptyOutDir: true,
		minify: 'esbuild'
	}
});
