import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth';
import { initDb } from './store';
import './styles.css';

initDb().then(() =>
  createRoot(document.getElementById('root')).render(
    <HashRouter><AuthProvider><App /></AuthProvider></HashRouter>
  )
);
