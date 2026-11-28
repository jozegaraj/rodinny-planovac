import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import UpdateBanner from './UpdateBanner.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <UpdateBanner />
    <App />
  </StrictMode>,
);
