import React from 'react';

export default function CheckoutModal({ url, onClose }) {
  if (!url) return null;

  return (
    <div style={backdropStyle} role="dialog" aria-modal="true">
      <div style={modalStyle}>
        <div style={headerStyle}>
          <button onClick={onClose} style={closeButtonStyle} aria-label="Close">✕</button>
        </div>
        <iframe
          src={url}
          title="Wompi Checkout"
          style={iframeStyle}
          sandbox="allow-forms allow-scripts allow-same-origin allow-popups"
        />
      </div>
    </div>
  );
}

const backdropStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};
const modalStyle = {
  width: 'min(980px, 96%)',
  height: '80vh',
  background: '#fff',
  borderRadius: 8,
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
};
const headerStyle = {
  height: 44,
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  padding: '0 8px',
  borderBottom: '1px solid #eee',
};
const closeButtonStyle = {
  border: 'none',
  background: 'transparent',
  fontSize: 18,
  cursor: 'pointer',
};
const iframeStyle = {
  border: 'none',
  width: '100%',
  height: '100%',
};
