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
            <img src={Logo} alt="Bumpups logo" className="logo-icon" />
          </div>

          {/* Right Section: CTA Button */}
          <div className="navbar-right">
            <button className="ai-chatbot-button">AI Video Chatbot</button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default NavBar;
