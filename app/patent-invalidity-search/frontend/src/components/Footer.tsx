import React from 'react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <span className="footer-copy">&copy;2026, Priorart.app</span>
        <nav className="footer-links">
          <a href="mailto:graemdesign@gmail.com">Email</a>
          <a href="https://www.linkedin.com/in/graem-krietzman/" target="_blank" rel="noreferrer">LinkedIn</a>
        </nav>
      </div>
    </footer>
  );
}
