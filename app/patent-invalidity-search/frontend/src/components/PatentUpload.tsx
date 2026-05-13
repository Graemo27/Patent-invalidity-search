import React, { useEffect, useRef, useState } from 'react';
import { X, FileText, Paperclip, Search, Loader2 } from 'lucide-react';
import Button from './Button';
import { useMatchMedia } from '../hooks/useMatchMedia';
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
  const [validationError, setValidationError] = useState<string | null>(null);
  const isNarrow = useMatchMedia('(max-width: 480px)');

  useEffect(() => {
    if (file) setValidationError(null);
  }, [file]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.name.toLowerCase().endsWith('.pdf')) {
      setFile(selected);
      setValidationError(null);
    }
  };

  const handleSearchClick = () => {
    if (!file) {
      setValidationError('Must upload a patent, or choose a demo patent to begin search');
      return;
    }

    onSearch();
  };

  return (
    <div className="patent-upload">
      <div className={`search-row${file ? ' search-row--with-file' : ''}`}>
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
              <button
                type="button"
                className="file-chip-close"
                onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                aria-label="Remove attached patent"
              >
                <X size={12} />
              </button>
            </div>
          )}
          <div className="search-input-wrap">
            <button
              className="search-attach-btn"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach file"
            >
              <Paperclip size={20} aria-hidden="true" />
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
              placeholder={
                isNarrow ? 'Upload patent, and add context' : 'Upload a patent, then add context if needed'
              }
            />
          </div>
        </div>
        <Button
          tone="contrast"
          variant="solid"
          size="huge"
          iconOnly={isNarrow}
          className="search-btn"
          onClick={handleSearchClick}
          disabled={loading}
          aria-label={isNarrow ? (loading ? 'Searching…' : 'Search') : undefined}
        >
          {isNarrow ? (
            loading ? (
              <Loader2 size={16} aria-hidden className="animate-spin" />
            ) : (
              <Search size={16} aria-hidden />
            )
          ) : loading ? (
            'Searching...'
          ) : (
            'Search'
          )}
        </Button>
      </div>
      {validationError && (
        <p className="patent-upload__error" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
