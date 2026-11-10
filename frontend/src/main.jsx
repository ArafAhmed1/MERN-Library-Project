import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import axios from 'axios';
import App from './App.jsx';
import store from '../store.js';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './styles/App.css';
import './styles/Bookshelf.css';
import './styles/BookCard.css';
import './styles/Header.css';
import './styles/Footer.css';
import './styles/SearchBar.css';
import './styles/PdfReader.css';
import './styles/BookDetails.css';
import './styles/AllBooks.css';

// Setup axios global defaults and auth interceptor
axios.defaults.withCredentials = true;
axios.interceptors.request.use((config) => {
  try {
    const userInfo = localStorage.getItem('userInfo')
      ? JSON.parse(localStorage.getItem('userInfo'))
      : null;
    if (userInfo?.token) {
      config.headers.Authorization = `Bearer ${userInfo.token}`;
    }
  } catch (e) {
    // ignore parse error
  }
  return config;
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>
);
