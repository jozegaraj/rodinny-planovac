import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import UpdateBanner from './UpdateBanner.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import './styles.css';
import { captureInviteCode } from './invite.js';

captureInviteCode();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <UpdateBanner />
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
