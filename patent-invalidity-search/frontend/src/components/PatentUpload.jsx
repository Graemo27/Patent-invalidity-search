import { useRef } from 'react';
import { Paperclip, X, FileText } from 'lucide-react';

export default function PatentUpload({ file, setFile, context, setContext, onSearch, loading }) {
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const selected = e.target.files[0];
    if (selected && selected.name.toLowerCase().endsWith('.pdf')) {
      setFile(selected);
    }
  };

  return (
    <div className="w-full max-w-[790px]">
      <div className="bg-bg-1 border border-border-3 rounded-[28px] shadow-[0px_8px_22px_0px_rgba(149,157,165,0.12)] p-[10px] flex gap-2 items-end">
        <div className="flex-1 flex flex-col gap-2">
          {file && (
            <div className="bg-bg-1 border border-border-3 rounded-2xl p-2 flex gap-2 items-center w-[320px] relative">
              <div className="bg-error rounded-lg p-3 flex items-center">
                <FileText size={16} className="text-white" />
              </div>
              <div className="flex flex-col w-[190px]">
                <span className="text-sm font-semibold text-fg-1 truncate">{file.name}</span>
                <span className="text-sm font-medium text-fg-2">PDF</span>
              </div>
              <button
                onClick={() => setFile(null)}
                className="absolute top-[5px] right-[5px] bg-fg-1 rounded-full flex items-center p-0.5"
              >
                <X size={12} className="text-white" />
              </button>
            </div>
          )}
          <div className="flex items-center">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="size-[50px] flex items-center justify-center rounded-full"
            >
              <Paperclip size={20} className="text-fg-2" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div className="flex-1 h-[50px] flex items-center">
              <input
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Provide additional context here..."
                className="w-full text-base text-fg-1 placeholder:text-fg-2 outline-none bg-transparent"
              />
            </div>
          </div>
        </div>
        <button
          onClick={onSearch}
          disabled={!file || loading}
          className={`h-[50px] px-5 rounded-full text-base font-semibold shrink-0 transition-colors ${
            file && !loading
              ? 'bg-bg-brand text-white'
              : 'bg-btn-disabled-bg text-btn-disabled-fg cursor-not-allowed'
          }`}
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>
    </div>
  );
}
