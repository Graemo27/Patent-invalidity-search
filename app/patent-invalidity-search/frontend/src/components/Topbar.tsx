import React from 'react';
import Button from './Button';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import './Topbar.css';

export default function Topbar() {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a href="/" className="topbar-logo">
          <Logo />
        </a>
        <div className="topbar-actions">
          <Button tone="contrast" variant="outline" size="small" className="topbar-contact">
            Contact us
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
