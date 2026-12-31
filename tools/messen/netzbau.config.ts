import { defineConfig } from 'vite';
import { stagesFixed } from '../bau';
export default defineConfig({ logLevel: 'error', publicDir: false, plugins: [stagesFixed('alle')], build: { target: 'es2022', minify: false, outDir: '/tmp/netzbau', emptyOutDir: true, lib: { entry: 'tools/messen/netzbau.ts', formats: ['iife'], name: 'netzbau', fileName: () => 'netzbau.js' } } });
