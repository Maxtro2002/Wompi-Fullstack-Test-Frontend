import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProductPage from './pages/ProductPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import SummaryPage from './pages/SummaryPage.jsx';
import FinalStatusPage from './pages/FinalStatusPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

function App() {
  return (
    <div className="app-root">
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/products" element={<ProductPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/summary" element={<SummaryPage />} />
        <Route path="/status" element={<FinalStatusPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
