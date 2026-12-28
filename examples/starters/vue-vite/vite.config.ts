import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { pintaVueCompilerOptions } from '@pinta/ui/vue';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: pintaVueCompilerOptions,
      },
    }),
  ],
});
