import React from 'react';
import './Bumpups.css';

function Bumpups() {
  return (
    <div className="bumpups">
      <div className="bumpups-container">
        <h2 className="bumpups-title">Do more with bumpups.com</h2>
        <p className="bumpups-subtitle">
          Process your videos to deliver insights across all industries. Ask questions, request summaries, analyses, and more with Bump-1.0.
        </p>
        <div className="bumpups-grid">
          <div className="bumpup-card">
            <div className="bumpup-icon">
              <i className="fas fa-video"></i>
            </div>
            <h3>Local Videos</h3>
            <p>Upload and process your own video files with advanced AI analysis</p>
          </div>
          <div className="bumpup-card">
            <div className="bumpup-icon">
              <i className="fas fa-comments"></i>
            </div>
            <h3>Video Chat</h3>
            <p>Have natural conversations with your videos using AI-powered chat</p>
          </div>
          <div className="bumpup-card">
            <div className="bumpup-icon">
              <i className="fab fa-youtube"></i>
            </div>
            <h3>AI YouTube</h3>
            <p>Extract insights and timestamps from any YouTube video instantly</p>
          </div>
          <div className="bumpup-card">
            <div className="bumpup-icon">
              <i className="fas fa-code"></i>
            </div>
            <h3>API</h3>
            <p>Integrate Bump-1.0 into your applications with our powerful API</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Bumpups;

