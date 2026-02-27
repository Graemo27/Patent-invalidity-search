import React from 'react';
import './Topbar.css';
import Logo from '../assets/Logo.svg';
import Button from './Button';

export default function Topbar(): React.ReactElement {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a href="/" className="topbar-logo">
          <img src={Logo} alt="Logo" className="topbar-logo-icon" />
        </a>
        <div className="topbar-actions">
          <Button
            tone="contrast"
            variant="ghost"
            size="sm"
            onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Pricing
          </Button>
          <Button tone="contrast" variant="solid" size="sm">
            Try our APIs
          </Button>
        </div>
      </div>
    </header>
  );
}
