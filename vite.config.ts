import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Całość trafia do jednego index.html: działa na GitHub Pages i po dwukliku z dysku.
export default defineConfig({ base: './', plugins: [react(), viteSingleFile()] });
