import React from 'react';
import { Button, Logo, ThemeToggle } from '@youcom/design-system';
import './Topbar.css';

export default function Topbar() {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a href="/" className="topbar-logo">
          <Logo />
        </a>
        <div className="topbar-actions">
          <ThemeToggle />
          <Button tone="contrast" variant="ghost" size="sm">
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
