import React from 'react';
import { useNavigate } from 'react-router-dom';

function SummaryPage() {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate('/checkout');
  };

  const handleConfirm = () => {
    navigate('/status');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Resumen</h1>
        <div className="step-indicator">
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
        </div>
      </header>
      <main className="app-content">
        <section className="section-card">
          <h2 className="section-title">Resumen de compra</h2>
          <p style={{ fontSize: '0.85rem', color: '#d1d5db' }}>
            Aquí mostraremos el detalle del pedido, dirección y método de pago (sin exponer datos sensibles).
          </p>
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-secondary" onClick={handleBack}>
          Volver
        </button>
        <button type="button" className="button-primary" onClick={handleConfirm}>
          Confirmar pago
        </button>
      </footer>
    </div>
  );
}

export default SummaryPage;
