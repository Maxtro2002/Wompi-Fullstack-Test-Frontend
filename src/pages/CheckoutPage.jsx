import React from 'react';
import { useNavigate } from 'react-router-dom';

function CheckoutPage() {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate('/');
  };

  const handleNext = () => {
    navigate('/summary');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Pago y envío</h1>
        <div className="step-indicator">
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
        </div>
      </header>
      <main className="app-content">
        <section className="section-card">
          <h2 className="section-title">Datos de tarjeta y entrega</h2>
          <p style={{ fontSize: '0.85rem', color: '#d1d5db' }}>
            Aquí construiremos el formulario de tarjeta de crédito y dirección de entrega.
          </p>
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-secondary" onClick={handleBack}>
          Volver
        </button>
        <button type="button" className="button-primary" onClick={handleNext}>
          Ver resumen
        </button>
      </footer>
    </div>
  );
}

export default CheckoutPage;
