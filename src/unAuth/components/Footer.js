import React from 'react';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <h3>About Us</h3>
            <p>Building amazing experiences for our users</p>
          </div>
          <div className="footer-section">
            <h3>Quick Links</h3>
            <ul>
              <li><a href="#privacy">Privacy Policy</a></li>
              <li><a href="#terms">Terms of Service</a></li>
              <li><a href="#support">Support</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h3>Connect</h3>
            <p>Follow us on social media</p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2025 MyApp. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

