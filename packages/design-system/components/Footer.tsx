import React from 'react';
import './Footer.css';

export default function Footer(): React.ReactElement {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <span className="footer-copy">©2026, You.com</span>
        <nav className="footer-links">
          <a href="#project-code">Project code</a>
          <a href="#demos">More demos</a>
          <a href="#docs">Docs</a>
          <a href="#discord">Discord</a>
        </nav>
      </div>
    </footer>
  );
}
