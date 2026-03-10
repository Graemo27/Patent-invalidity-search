import React, { useRef } from 'react';
import { X, FileText } from 'lucide-react';
import { Button } from '@youcom/design-system';
import './PatentUpload.css';

interface PatentUploadProps {
  file: File | null;
  setFile: (file: File | null) => void;
  context: string;
  setContext: (context: string) => void;
  onSearch: () => void;
  loading: boolean;
}

export default function PatentUpload({ file, setFile, context, setContext, onSearch, loading }: PatentUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.name.toLowerCase().endsWith('.pdf')) {
      setFile(selected);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: 790 }}>
      <div className="search-row" style={{ borderRadius: file ? '28px' : 'var(--border-radius-full)' }}>
        <div className="search-left-col">
          {file && (
            <div className="file-chip">
              <div className="file-chip-icon">
                <FileText size={16} color="white" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="file-chip-name">{file.name}</span>
                <span className="file-chip-type">PDF</span>
              </div>
              <button className="file-chip-close" onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                <X size={12} color="white" />
              </button>
            </div>
          )}
          <div className="search-input-wrap">
            <button
              className="search-attach-btn"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach file"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
              </svg>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <input
              type="text"
              className="search-input"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Provide additional context here..."
            />
          </div>
        </div>
        <Button
          tone="brand"
          variant="solid"
          size="lg"
          className="search-btn"
          onClick={onSearch}
          disabled={!file || loading}
        >
          {loading ? 'Searching...' : 'Search'}
        </Button>
      </div>
    </div>
  );
}
