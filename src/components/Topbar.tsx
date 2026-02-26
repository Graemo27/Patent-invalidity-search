import React from 'react';
import './Topbar.css';
import Logo from '../assets/Logo.svg';

export default function Topbar(): React.ReactElement {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a href="/" className="topbar-logo">
          <img src={Logo} alt="Logo" className="topbar-logo-icon" />
        </a>
        <div className="topbar-actions">
          <a href="#pricing" className="topbar-link">Pricing</a>
          <button type="button" className="topbar-cta">Try our APIs</button>
        </div>
      </div>
    </header>
  );
}
