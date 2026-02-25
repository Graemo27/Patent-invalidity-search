import React, { useState } from 'react';
import './Timestamp.css';

function Timestamp() {
  const [youtubeUrl, setYoutubeUrl] = useState('');

  const handleGenerate = () => {
    // Placeholder functionality - will be implemented later
    console.log('Generating timestamps for:', youtubeUrl);
  };

  return (
    <div className="timestamp">
      <div className="timestamp-container">
        <h2 className="timestamp-title">Generate Timestamps with Bump-1.0</h2>
        <p className="timestamp-subtitle">Enter a YouTube video URL to get AI-powered timestamps and insights</p>
        <div className="timestamp-input-wrapper">
          <input 
            type="text" 
            className="timestamp-input"
            placeholder="https://www.youtube.com/watch?v=..."
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
          />
          <button className="generate-button" onClick={handleGenerate}>
            Generate
          </button>
        </div>
      </div>
    </div>
  );
}

export default Timestamp;

