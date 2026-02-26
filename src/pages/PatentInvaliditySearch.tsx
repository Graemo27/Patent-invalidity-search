import React, { useState } from 'react';
import './PatentInvaliditySearch.css';
import Topbar from '../components/Topbar';

export default function PatentInvaliditySearch(): React.ReactElement {
  const [patentInput, setPatentInput] = useState('');

  const handleSearch = (): void => {
    console.log('Search:', patentInput);
  };

  return (
    <div className="patent-page">
      <Topbar />

      <main className="main">
        <h1 className="main-title">Patent Invalidity Search</h1>
        <p className="main-description">
          Upload a patent or enter a valid application number from uspto.gov.
        </p>
        <p className="main-description">
          Receive an industry-grade invalidity search table.
        </p>
        <div className="search-row">
          <div className="search-input-wrap">
            <span className="search-input-icon" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
            </span>
            <input
              type="text"
              className="search-input"
              placeholder="Patent number goes here..."
              value={patentInput}
              onChange={(e) => setPatentInput(e.target.value)}
              aria-label="Patent number or application number"
            />
          </div>
          <button type="button" className="search-button" onClick={handleSearch}>
            Search
          </button>
        </div>
      </main>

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
    </div>
  );
}
