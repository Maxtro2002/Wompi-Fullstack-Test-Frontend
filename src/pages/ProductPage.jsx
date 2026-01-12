import React from 'react';
import { useNavigate } from 'react-router-dom';

function ProductPage() {
  const navigate = useNavigate();

  const handleStartCheckout = () => {
    navigate('/checkout');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Wompi Sneaker Shop</h1>
        <div className="step-indicator">
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
        </div>
      </header>
      <main className="app-content">
        <section className="section-card">
          <h2 className="section-title">Producto y stock</h2>
          <p style={{ fontSize: '0.85rem', color: '#d1d5db' }}>
            Aquí mostraremos el catálogo y las unidades disponibles.
          </p>
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-primary" onClick={handleStartCheckout}>
          Continuar a pago
        </button>
      </footer>
    </div>
  );
}

export default ProductPage;
