import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {loadEngine} from './scoring.ts';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/playfair-display/latin-400-italic.css';
import './app.css';
async function start(){await loadEngine();createRoot(document.getElementById('root')!).render(<App/>);if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).catch(console.warn)}
void start();
