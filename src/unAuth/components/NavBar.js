import React from 'react';
import './NavBar.css';
import Logo from '../../assets/Logo.svg';

function NavBar() {
  return (
    <nav className="navbar">
      <div className="navbar-content-wrapper">
        <div className="navbar-container">
          {/* Logo Section */}
          <div className="navbar-logo">
            <img src={Logo} alt="Positivus logo" className="logo-icon" />
          </div>

          {/* Right Section: Menu + Button */}
          <div className="navbar-right">
            <ul className="navbar-menu">
              <li><a href="#about">About us</a></li>
              <li><a href="#services">Services</a></li>
              <li><a href="#use-cases">Use Cases</a></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#blog">Blog</a></li>
            </ul>

            <button className="quote-button">Request a quote</button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default NavBar;
