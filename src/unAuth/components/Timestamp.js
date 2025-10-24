import React, { useState, useEffect } from 'react';
import './Timestamp.css';

function Timestamp() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="timestamp">
      <div className="timestamp-container">
        <div className="time-display">
          {currentTime.toLocaleTimeString()}
        </div>
        <div className="date-display">
          {currentTime.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </div>
      </div>
    </div>
  );
}

export default Timestamp;

