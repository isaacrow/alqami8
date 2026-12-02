import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '../object/object.css';
import { PlayApp } from './PlayApp';

// play.html: the family games from the Alqami iOS app, with the collection's own objects.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PlayApp />
  </React.StrictMode>,
);
