import React from 'react';
import './SearchRow.css';
import Button from './core/Button';

interface SearchRowProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  placeholder?: string;
}

export default function SearchRow({
  value,
  onChange,
  onSearch,
  placeholder = 'Patent number goes here...',
}: SearchRowProps): React.ReactElement {
  return (
    <div className="search-row">
      <div className="search-input-wrap">
        <Button tone="default" variant="ghost" size="lg" iconOnly aria-label="Attach file">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
          </svg>
        </Button>
        <input
          type="text"
          className="search-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Patent number or application number"
        />
      </div>
      <Button tone="brand" variant="solid" size="lg" onClick={onSearch}>
        Search
      </Button>
    </div>
  );
}
