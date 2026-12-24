import {defineConfig} from 'vite'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({base:'./',plugins:[tailwindcss()],build:{outDir:'out/design-reference',emptyOutDir:true,rollupOptions:{input:'reference.html'}}})
