import React from 'react';
import ReactDOM from 'react-dom/client';
import AdminDashboard from './components/AdminDashboard.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AdminDashboard 
      isOpen={true} 
      isStandalone={true} 
      onClose={() => {
        window.location.href = '/';
      }}
    />
  </React.StrictMode>,
);
