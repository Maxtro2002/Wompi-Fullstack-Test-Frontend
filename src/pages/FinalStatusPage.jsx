import React from 'react';
import { useNavigate } from 'react-router-dom';

function FinalStatusPage() {
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Estado de pago</h1>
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
          <h2 className="section-title">Pago procesado</h2>
          <p style={{ fontSize: '0.85rem', color: '#bbf7d0' }}>
            Aquí mostraremos el resultado final de la transacción (aprobada, pendiente o rechazada).
          </p>
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-primary" onClick={handleGoHome}>
          Volver a productos
        </button>
      </footer>
    </div>
  );
}

export default FinalStatusPage;
