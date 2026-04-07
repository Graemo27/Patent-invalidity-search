import React, { useState, useCallback, useEffect } from 'react';
import './App.css';
import { API_BASE } from './config';
import Topbar from './components/Topbar';
import Footer from './components/Footer';
import PatentUpload from './components/PatentUpload';
import ClaimSelector from './components/ClaimSelector';
import WorkflowProgress from './components/WorkflowProgress';
import ReportViewer from './components/ReportViewer';

const PHASE = {
  UPLOAD: 'upload',
  ANALYZING: 'analyzing',
  CLAIMS: 'claims',
  SEARCHING: 'searching',
  COMPLETE: 'complete',
} as const;

type Phase = (typeof PHASE)[keyof typeof PHASE];

interface Claim {
  number: number;
  type: string;
  parent_claim?: number;
  text: string;
}

interface PatentMetadata {
  patent_number?: string;
  title?: string;
  abstract?: string;
}

export default function App() {
  const [phase, setPhase] = useState<Phase>(PHASE.UPLOAD);
  const [file, setFile] = useState<File | null>(null);
  const [context, setContext] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [metadata, setMetadata] = useState<PatentMetadata | null>(null);
  const [currentStep, setCurrentStep] = useState('');
  const [stepData, setStepData] = useState<Record<string, { elapsed?: number; message?: string }>>({});
  const [resultCount, setResultCount] = useState(0);
  const [sourceCounts, setSourceCounts] = useState<Record<string, number>>({});
  const [recentSources, setRecentSources] = useState<Record<string, { title: string; url: string }>>({});
  const [report, setReport] = useState<unknown>(null);
  const [strategy, setStrategy] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'waking' | 'ready'>('checking');
  const [sampleLoading, setSampleLoading] = useState<string | null>(null);

  // Wake-up probe: the backend lives on Render's free tier and sleeps when idle.
  // On mount we ping /api/health. If it doesn't respond within 2s we surface a
  // "waking up" banner and keep polling until we get a successful response.
  useEffect(() => {
    let cancelled = false;
    const wakingTimer = window.setTimeout(() => {
      if (!cancelled) {
        setBackendStatus(prev => (prev === 'checking' ? 'waking' : prev));
      }
    }, 2000);

    const pingHealth = async (attempt = 0): Promise<void> => {
      try {
        const resp = await fetch(`${API_BASE}/api/health`, { cache: 'no-store' });
        if (cancelled) return;
        if (resp.ok) {
          setBackendStatus('ready');
          window.clearTimeout(wakingTimer);
          return;
        }
        throw new Error(`health ${resp.status}`);
      } catch {
        if (cancelled) return;
        // Retry with a short delay while the instance is still spinning up.
        if (attempt < 30) {
          window.setTimeout(() => { void pingHealth(attempt + 1); }, 3000);
        }
      }
    };

    void pingHealth();

    return () => {
      cancelled = true;
      window.clearTimeout(wakingTimer);
    };
  }, []);

  const resetApp = useCallback(() => {
    setPhase(PHASE.UPLOAD);
    setFile(null);
    setContext('');
    setSessionId(null);
    setClaims([]);
    setMetadata(null);
    setCurrentStep('');
    setStepData({});
    setResultCount(0);
    setSourceCounts({});
    setRecentSources({});
    setReport(null);
    setStrategy(null);
    setError(null);
    setLoading(false);
  }, []);

  const loadSamplePatent = useCallback(async (filename: string) => {
    setSampleLoading(filename);
    setError(null);
    try {
      const resp = await fetch(`${API_BASE}/api/sample-patents/${filename}`);
      if (!resp.ok) throw new Error(`Failed to load sample (${resp.status})`);
      const blob = await resp.blob();
      setFile(new File([blob], filename, { type: 'application/pdf' }));
      setBackendStatus('ready');
    } catch (err) {
      setError('Could not load sample patent — the server may be waking up, please try again in a moment.');
    } finally {
      setSampleLoading(null);
    }
  }, []);

  const handleSearch = useCallback(async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      // Upload
      const formData = new FormData();
      formData.append('file', file);
      const uploadResp = await fetch(`${API_BASE}/api/upload`, { method: 'POST', body: formData });
      if (!uploadResp.ok) throw new Error('Upload failed');
      const { session_id } = await uploadResp.json();
      setSessionId(session_id);
      setBackendStatus('ready');

      // Analyze
      setPhase(PHASE.ANALYZING);
      setCurrentStep('analyzing');
      const analyzeResp = await fetch(`${API_BASE}/api/analyze/${session_id}`, { method: 'POST' });
      if (!analyzeResp.ok) throw new Error('Analysis failed');
      const { metadata: meta, claims: parsedClaims } = await analyzeResp.json();
      setMetadata(meta);
      setClaims(parsedClaims);
      setPhase(PHASE.CLAIMS);
      setLoading(false);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }, [file]);

  const handleClaimSubmit = useCallback(async (selectedClaims: number[]) => {
    setPhase(PHASE.SEARCHING);
    setCurrentStep('analyzing');
    setError(null);

    try {
      const resp = await fetch(`${API_BASE}/api/search/${sessionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selected_claims: selectedClaims, context }),
      });

      if (!resp.ok) throw new Error('Search request failed');

      // Read SSE stream
      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let eventType = '';
      let eventData = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7);
          } else if (line.startsWith('data: ')) {
            eventData = line.slice(6);
            try {
              const data = JSON.parse(eventData);

              if (eventType === 'step') {
                setCurrentStep(data.step);
                setStepData(prev => ({
                  ...prev,
                  [data.step]: { ...prev[data.step], message: data.message },
                }));
              } else if (eventType === 'step_done') {
                setStepData(prev => ({
                  ...prev,
                  [data.step]: { ...prev[data.step], elapsed: data.elapsed },
                }));
                if (data.result_count) setResultCount(data.result_count);
              } else if (eventType === 'source') {
                setSourceCounts(prev => ({ ...prev, [data.db]: (prev[data.db] ?? 0) + 1 }));
                if (data.url) {
                  setRecentSources(prev => ({ ...prev, [data.db]: { title: data.title, url: data.url } }));
                }
              } else if (eventType === 'complete') {
                setReport(data.report);
                setStrategy(data.strategy);
                setPhase(PHASE.COMPLETE);
              } else if (eventType === 'error') {
                setError(data.message);
              }
            } catch {
              // Ignore parse errors in stream
            }
            eventType = '';
            eventData = '';
          }
        }
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }, [sessionId, context]);

  return (
    <div className="app">
      <Topbar />

      <main className="app-main">
        <div className="app-hero">
          <h1 className="app-hero-title">
            Patent Invalidity Search
          </h1>
          <p className="app-hero-subtitle">
            Upload a patent and optionally provide additional context if needed.
            {' '}Try{' '}
            <a
              className={`app-sample-link${sampleLoading === 'US_20180209628_A1_I.pdf' ? ' is-loading' : ''}`}
              onClick={() => loadSamplePatent('US_20180209628_A1_I.pdf')}
            >
              portable lighting devices
            </a>
            {' '}or{' '}
            <a
              className={`app-sample-link${sampleLoading === 'US_20220024575_A1_I.pdf' ? ' is-loading' : ''}`}
              onClick={() => loadSamplePatent('US_20220024575_A1_I.pdf')}
            >
              paramotor with contrarotation
            </a>.
          </p>
        </div>

        <div className="app-content">
          {backendStatus === 'waking' && (
            <div className="app-warming-banner" role="status" aria-live="polite">
              <div className="app-warming-spinner" aria-hidden="true" />
              <div className="app-warming-text">
                <strong>Server is waking up.</strong>
                {' '}This demo runs on a free-tier backend that sleeps when idle.
                It usually takes 30–60 seconds to spin up on the first request.
                You can still click a sample or upload a patent — it will start
                automatically as soon as the server is ready.
              </div>
            </div>
          )}
          {/* Upload / Input phase */}
          {phase === PHASE.UPLOAD && (
            <PatentUpload
              file={file}
              setFile={setFile}
              context={context}
              setContext={setContext}
              onSearch={handleSearch}
              loading={loading}
            />
          )}

          {/* Analyzing phase */}
          {phase === PHASE.ANALYZING && (
            <WorkflowProgress
              currentStep="analyzing"
              stepData={stepData}
              resultCount={0}
            />
          )}

          {/* Claim selection phase */}
          {phase === PHASE.CLAIMS && (
            <>
              <WorkflowProgress
                currentStep="analyzing"
                stepData={stepData}
                resultCount={0}
                paused
              />
              <ClaimSelector claims={claims} onSubmit={handleClaimSubmit} />
            </>
          )}

          {/* Searching / synthesis phase */}
          {phase === PHASE.SEARCHING && (
            <>
              <WorkflowProgress
                currentStep={currentStep}
                stepData={stepData}
                resultCount={resultCount}
                sourceCounts={sourceCounts}
                recentSources={recentSources}
              />
              <ReportViewer loading={currentStep === 'synthesizing'} />
            </>
          )}

          {/* Complete phase */}
          {phase === PHASE.COMPLETE && (
            <>
              <WorkflowProgress
                currentStep="synthesizing"
                stepData={stepData}
                resultCount={resultCount}
                done
                onReset={resetApp}
              />
              <ReportViewer
                report={report as any}
                strategy={strategy}
                metadata={metadata}
                sessionId={sessionId}
                loading={false}
              />
            </>
          )}

          {error && (
            <div className="app-error">
              {error}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
