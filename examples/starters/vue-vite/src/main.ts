import { createApp } from 'vue';
import '@pinta/ui/pinta.css';
import { pintaVuePlugin } from '@pinta/ui/vue';
import { initPintaEnvironment } from '@pinta/ui/environment';
import App from './App.vue';

initPintaEnvironment();
createApp(App).use(pintaVuePlugin).mount('#app');
