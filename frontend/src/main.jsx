
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './Pages.css';
import './index.css';
import { AuthProvider } from './auth.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
 
    <AuthProvider>
      <App />
    </AuthProvider>
  
);

