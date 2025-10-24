import React from 'react';
import './Bumpups.css';

function Bumpups() {
  return (
    <div className="bumpups">
      <div className="bumpups-container">
        <h2 className="bumpups-title">Features</h2>
        <div className="bumpups-grid">
          <div className="bumpup-card">
            <h3>Fast</h3>
            <p>Lightning-fast performance for the best user experience</p>
          </div>
          <div className="bumpup-card">
            <h3>Reliable</h3>
            <p>Built with the most trusted technologies</p>
          </div>
          <div className="bumpup-card">
            <h3>Secure</h3>
            <p>Your data is safe with enterprise-grade security</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Bumpups;

