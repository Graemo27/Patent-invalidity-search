import React from 'react';
import './LandingPage.css';

function LandingPage() {
  return (
    <div className="landing-page">
      <div className="landing-container">
        <h1 className="landing-title">Hello Landing Page</h1>
        <p className="landing-subtitle">Welcome to your new React application</p>
        <div className="landing-actions">
          <button className="btn-primary">Get Started</button>
          <button className="btn-secondary">Learn More</button>
        </div>
      </div>
    </div>
  );
}

export default LandingPage;

