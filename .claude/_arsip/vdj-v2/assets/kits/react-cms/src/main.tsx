import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../css/tokens.css';
import '../css/base.css';
import './ui.css';
import './app.css';
import App from './App';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
