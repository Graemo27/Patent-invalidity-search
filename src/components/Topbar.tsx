'use client'

import React from 'react'
import './Topbar.css'
import Button from './core/Button'
import ThemeToggle from './ThemeToggle'
import Logo from './Logo'

export default function Topbar(): React.ReactElement {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a href="/" className="topbar-logo">
          <Logo />
        </a>
        <div className="topbar-actions">
          <ThemeToggle />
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
