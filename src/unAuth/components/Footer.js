import React from 'react';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-hero">
          <h2 className="footer-hero-title">#1 AI Video Model</h2>
          <p className="footer-hero-description">
            Bump AI will watch any video and deliver insights across all industries.
          </p>
        </div>
        <div className="footer-content">
          <div className="footer-section">
            <h3>Product</h3>
            <ul>
              <li><a href="#news">News</a></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#changelog">Product Changelog</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h3>Features</h3>
            <ul>
              <li><a href="#workspaces">Workspaces</a></li>
              <li><a href="#creator-studio">Creator Studio</a></li>
              <li><a href="#youtube-videos">YouTube Videos</a></li>
              <li><a href="#local-videos">Local Videos</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h3>API</h3>
            <ul>
              <li><a href="#startups">Startups</a></li>
              <li><a href="#zapier">Zapier</a></li>
              <li><a href="#enterprise">Enterprise</a></li>
              <li><a href="#api-docs">API Documentation</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2025 Bumpups. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

