import React from 'react';
import { useNavigate } from 'react-router-dom';

function FinalStatusPage() {
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate('/products');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Payment status</h1>
        <div className="step-indicator">
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
        </div>
      </header>
      <main className="app-content">
        <section className="section-card">
          <h2 className="section-title">Payment processed</h2>
          <p style={{ fontSize: '0.85rem', color: '#bbf7d0' }}>
            Here we will display the final result of the transaction (approved, pending or rejected).
          </p>
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-primary" onClick={handleGoHome}>
          Back to products
        </button>
      </footer>
    </div>
  );
}

export default FinalStatusPage;
