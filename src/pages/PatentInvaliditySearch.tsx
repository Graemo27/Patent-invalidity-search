import React, { useState } from 'react';
import './PatentInvaliditySearch.css';
import Topbar from '../components/Topbar';
import SearchRow from '../components/SearchRow';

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
        <SearchRow
          value={patentInput}
          onChange={setPatentInput}
          onSearch={handleSearch}
        />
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
