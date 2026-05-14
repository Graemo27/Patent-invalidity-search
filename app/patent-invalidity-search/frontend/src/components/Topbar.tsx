import React from 'react';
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
          <a
            href="https://forms.gle/XX6ZouAP96sFXgWW8"
            className="btn btn--contrast-outline btn--small topbar-contact"
            target="_blank"
            rel="noreferrer"
          >
            Give feedback
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
