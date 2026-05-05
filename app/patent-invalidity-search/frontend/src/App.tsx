import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, RotateCcw, CircleStop } from 'lucide-react';
import './App.css';
import { API_BASE } from './config';
import Topbar from './components/Topbar';
import Footer from './components/Footer';
import PatentUpload from './components/PatentUpload';
import ClaimSelector from './components/ClaimSelector';
import WorkflowProgress from './components/WorkflowProgress';
import ReportViewer from './components/ReportViewer';
import Button from './components/Button';
import PasswordGate from './components/PasswordGate';

const PHASE = {
  UPLOAD: 'upload',
  ANALYZING: 'analyzing',
  CLAIMS: 'claims',
  SEARCHING: 'searching',
  COMPLETE: 'complete',
} as const;

type Phase = (typeof PHASE)[keyof typeof PHASE];
type AuthStatus = 'checking' | 'locked' | 'unlocked';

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
  const [authStatus, setAuthStatus] = useState<AuthStatus>('checking');
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>(PHASE.UPLOAD);
  const [file, setFile] = useState<File | null>(null);
  const [context, setContext] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [metadata, setMetadata] = useState<PatentMetadata | null>(null);
  const [currentStep, setCurrentStep] = useState('');
  const [stepData, setStepData] = useState<Record<string, { elapsed?: number; message?: string }>>({});
  const [resultCount, setResultCount] = useState(0);
  // The backend emits source events in tight bursts (one batch per upstream
  // API response), which React batches into chunky count jumps. We push raw
  // events into a per-database FIFO and drain one item per database on each
  // tick (see ticker effect below) so all four DB counters animate in
  // parallel at the same steady rate.
  const sourceBufferRef = useRef<Record<string, Array<{ title?: string; url?: string }>>>({});
  const [displayedSourceCounts, setDisplayedSourceCounts] = useState<Record<string, number>>({});
  const [displayedRecentSources, setDisplayedRecentSources] = useState<Record<string, { title: string; url: string }>>({});
  // When backend emits step_done(searching), the source buffer may still have
  // unrendered items. We hold all subsequent stream events in this queue and
  // flip drainBeforeFlushRef so the ticker (a) accelerates the drain rate and
  // (b) flushes the queue once every DB buffer is empty. This guarantees the
  // user sees every counted source before the step transitions to determining.
  const pendingEventsRef = useRef<Array<{ type: string; data: any }>>([]);
  const drainBeforeFlushRef = useRef(false);
  // Controls whether the DB source sub-list is shown in WorkflowProgress.
  // We only flip this true (inside the same interval tick as the first drain)
  // so React batches it with the initial count updates → all four DB rows
  // appear in one atomic render, never one-by-one.
  const [sourcesRevealed, setSourcesRevealed] = useState(false);
  // Synthesis sub-tasks (3 parallel Claude calls during the "determining"
  // step). Backend emits one synth_subtask event with status='running' per
  // task at start, then status='done' as each finishes.
  const [synthSubtasks, setSynthSubtasks] = useState<Record<string, { label?: string; status: 'running' | 'done' }>>({});
  const [report, setReport] = useState<unknown>(null);
  const [strategy, setStrategy] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'waking' | 'ready'>('checking');
  const [sampleLoading, setSampleLoading] = useState<string | null>(null);
  const activeRequestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;

    const checkAccess = async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/auth/status`, {
          cache: 'no-store',
          credentials: 'include',
        });
        if (cancelled) return;

        if (!resp.ok) {
          setAuthStatus('locked');
          return;
        }

        const data = await resp.json();
        if (data?.authenticated && data?.csrf_token) {
          setCsrfToken(data.csrf_token);
          setAuthStatus('unlocked');
        } else {
          setAuthStatus('locked');
        }
      } catch {
        if (!cancelled) setAuthStatus('locked');
      }
    };

    void checkAccess();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthenticated = useCallback((nextCsrfToken: string) => {
    setCsrfToken(nextCsrfToken);
    setAuthStatus('unlocked');
  }, []);

  // Wake-up probe: the backend lives on a free-tier host and sleeps when idle.
  // On mount we ping /api/health. If it doesn't respond within 2s we surface a
  // "waking up" banner and keep polling with a gentle backoff until we get a
  // successful response.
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
        const delay = attempt < 30 ? 1000 : attempt < 90 ? 3000 : 10_000;
        window.setTimeout(() => { void pingHealth(attempt + 1); }, delay);
      }
    };

    void pingHealth();

    return () => {
      cancelled = true;
      window.clearTimeout(wakingTimer);
    };
  }, []);

  // Applies a single SSE event to React state. Shared between the live SSE
  // handler (normal path) and the ticker's flush logic (deferred path used
  // when we hold events back until the source buffer drains).
  const applyStreamEvent = useCallback((eventType: string, data: any) => {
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
    } else if (eventType === 'synth_subtask') {
      setSynthSubtasks(prev => ({
        ...prev,
        [data.key]: {
          label: data.label ?? prev[data.key]?.label,
          status: data.status,
        },
      }));
    } else if (eventType === 'complete') {
      setReport(data.report);
      setStrategy(data.strategy);
      setPhase(PHASE.COMPLETE);
    } else if (eventType === 'error') {
      setError(data.message);
    }
  }, []);

  // Source ticker: drains sourceBufferRef one item at a time on a fixed
  // interval so the per-database counts animate smoothly instead of jumping
  // in chunks. The 1s startup delay lets the user notice the "Searching for
  // prior art" step before the numbers start rising.
  //
  // Sync gate: we wait until every expected DB has at least one buffered item
  // before revealing any of them, so all four databases "come alive" at the
  // exact same tick. A 10s fallback opens the gate regardless, in case one DB
  // returns no results.
  useEffect(() => {
    if (phase !== PHASE.SEARCHING) return;

    const EXPECTED_DBS = ['google_patents', 'uspto', 'pct_wipo', 'scholarly'];
    const SYNC_TIMEOUT_MS = 10_000;

    let started = false;
    let gateOpen = false;
    // Tracks whether we've already called setSourcesRevealed(true) for this
    // run. Independent of gateOpen, because the timeout can flip gateOpen
    // between interval ticks — we still need to fire the React state update
    // on the FIRST tick that actually drains, regardless of who opened it.
    let hasRevealed = false;

    const startDelay = window.setTimeout(() => { started = true; }, 1000);
    // Fallback: open the gate regardless after SYNC_TIMEOUT_MS so a slow or
    // missing DB doesn't block the others forever.
    const syncTimeout = window.setTimeout(() => { gateOpen = true; }, 1000 + SYNC_TIMEOUT_MS);

    const interval = window.setInterval(() => {
      if (!started) return;

      // Hold until every expected DB has buffered at least one source (or
      // the fallback timeout fires), so all databases reveal simultaneously.
      // Once we're in flush mode (backend has signaled step_done(searching))
      // searching is over — open the gate immediately so the drain isn't
      // blocked by a DB that never returned any sources.
      if (!gateOpen) {
        if (drainBeforeFlushRef.current) {
          gateOpen = true;
        } else {
          const allReady = EXPECTED_DBS.every(
            db => (sourceBufferRef.current[db]?.length ?? 0) > 0
          );
          if (allReady) gateOpen = true;
          else return;
        }
      }

      // While flushing the post-search backlog we drain faster so the user
      // isn't waiting minutes for a long buffer to empty out.
      const itemsPerDb = drainBeforeFlushRef.current ? 5 : 1;

      // Drain from EACH non-empty DB buffer this tick, so all databases tick
      // up in parallel rather than one finishing before the next starts.
      const drained: Array<{ db: string; title?: string; url?: string }> = [];
      for (const db of Object.keys(sourceBufferRef.current)) {
        for (let i = 0; i < itemsPerDb; i++) {
          const item = sourceBufferRef.current[db].shift();
          if (!item) break;
          drained.push({ db, ...item });
        }
      }

      // If buffers are empty AND we're holding queued events, this tick is
      // the moment to release them — searching counts have caught up to the
      // backend's actual progress, so it's safe to advance the step.
      if (drained.length === 0) {
        if (drainBeforeFlushRef.current) {
          const allEmpty = Object.values(sourceBufferRef.current).every(
            buf => buf.length === 0
          );
          if (allEmpty) {
            const queued = pendingEventsRef.current;
            pendingEventsRef.current = [];
            drainBeforeFlushRef.current = false;
            for (const ev of queued) {
              applyStreamEvent(ev.type, ev.data);
            }
          }
        }
        return;
      }

      // First drain after the gate opens — flip sourcesRevealed in the same
      // batch as the count updates so React renders all four DB rows in a
      // single atomic commit.
      if (!hasRevealed) {
        hasRevealed = true;
        setSourcesRevealed(true);
      }

      setDisplayedSourceCounts(prev => {
        const next = { ...prev };
        for (const { db } of drained) {
          next[db] = (next[db] ?? 0) + 1;
        }
        return next;
      });
      setDisplayedRecentSources(prev => {
        const next = { ...prev };
        for (const { db, title, url } of drained) {
          if (url) next[db] = { title: title ?? '', url };
        }
        return next;
      });
    }, 500);

    return () => {
      window.clearTimeout(startDelay);
      window.clearTimeout(syncTimeout);
      window.clearInterval(interval);
    };
  }, [phase, applyStreamEvent]);

  const resetApp = useCallback(() => {
    activeRequestRef.current?.abort();
    activeRequestRef.current = null;
    setPhase(PHASE.UPLOAD);
    setFile(null);
    setContext('');
    setSessionId(null);
    setClaims([]);
    setMetadata(null);
    setCurrentStep('');
    setStepData({});
    setResultCount(0);
    sourceBufferRef.current = {};
    pendingEventsRef.current = [];
    drainBeforeFlushRef.current = false;
    setDisplayedSourceCounts({});
    setDisplayedRecentSources({});
    setSourcesRevealed(false);
    setSynthSubtasks({});
    setReport(null);
    setStrategy(null);
    setError(null);
    setLoading(false);
  }, []);

  const hasActivityHeader = phase !== PHASE.UPLOAD;

  const handleDownloadCurrentPatent = useCallback(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [file]);

  const handleDownloadReport = useCallback(async () => {
    if (!sessionId) return;

    try {
      const patentNum = metadata?.patent_number || 'patent';
      const resp = await fetch(`${API_BASE}/api/download/${sessionId}/md`, {
        credentials: 'include',
      });
      if (!resp.ok) throw new Error('Report download failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invalidity_Report_${patentNum.replace(/\s/g, '_')}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [metadata?.patent_number, sessionId]);

  const handleStopSearch = useCallback(() => {
    activeRequestRef.current?.abort();
    activeRequestRef.current = null;
    resetApp();
  }, [resetApp]);

  const loadSamplePatent = useCallback(async (filename: string) => {
    setSampleLoading(filename);
    setError(null);
    try {
      const resp = await fetch(`${API_BASE}/api/sample-patents/${filename}`, {
        credentials: 'include',
      });
      if (!resp.ok) throw new Error(`Failed to load sample (${resp.status})`);
      const blob = await resp.blob();
      setFile(new File([blob], filename, { type: 'application/pdf' }));
    } catch (err) {
      setError('Could not load sample patent — the server may be waking up, please try again in a moment.');
    } finally {
      setSampleLoading(null);
    }
  }, []);

  const handleSearch = useCallback(async () => {
    if (!file || !csrfToken) return;
    const controller = new AbortController();
    activeRequestRef.current = controller;
    setLoading(true);
    setError(null);

    try {
      // Upload
      const formData = new FormData();
      formData.append('file', file);
      const uploadResp = await fetch(`${API_BASE}/api/upload`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-CSRF-Token': csrfToken },
        body: formData,
        signal: controller.signal,
      });
      if (!uploadResp.ok) throw new Error('Upload failed');
      const { session_id } = await uploadResp.json();
      setSessionId(session_id);
      setBackendStatus('ready');

      // Analyze
      setPhase(PHASE.ANALYZING);
      setCurrentStep('analyzing');
      const analyzeResp = await fetch(`${API_BASE}/api/analyze/${session_id}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-CSRF-Token': csrfToken },
        signal: controller.signal,
      });
      if (!analyzeResp.ok) throw new Error('Analysis failed');
      const { metadata: meta, claims: parsedClaims } = await analyzeResp.json();
      setMetadata(meta);
      setClaims(parsedClaims);
      setPhase(PHASE.CLAIMS);
      setLoading(false);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError((err as Error).message);
      setLoading(false);
    } finally {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
      }
    }
  }, [csrfToken, file]);

  const handleClaimSubmit = useCallback(async (selectedClaims: number[]) => {
    if (!csrfToken) return;

    const controller = new AbortController();
    activeRequestRef.current = controller;
    setPhase(PHASE.SEARCHING);
    setCurrentStep('analyzing');
    setError(null);

    try {
      const resp = await fetch(`${API_BASE}/api/search/${sessionId}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ selected_claims: selectedClaims, context }),
        signal: controller.signal,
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

              if (eventType === 'source') {
                const db = data.db;
                if (!sourceBufferRef.current[db]) {
                  sourceBufferRef.current[db] = [];
                }
                sourceBufferRef.current[db].push({
                  title: data.title,
                  url: data.url,
                });
              } else if (drainBeforeFlushRef.current) {
                // We're holding events back until the source buffer drains.
                // Queue this one — the ticker will apply it once the UI has
                // caught up to the real source count.
                pendingEventsRef.current.push({ type: eventType, data });
              } else {
                applyStreamEvent(eventType, data);
                // step_done(searching) is the trigger to start holding back
                // subsequent events until the buffer drains in the UI.
                if (eventType === 'step_done' && data.step === 'searching') {
                  drainBeforeFlushRef.current = true;
                }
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
      if ((err as Error).name === 'AbortError') return;
      setError((err as Error).message);
    } finally {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
      }
    }
  }, [sessionId, context, csrfToken, applyStreamEvent]);

  if (authStatus !== 'unlocked') {
    return (
      <div className="app">
        <Topbar />
        <PasswordGate
          checking={authStatus === 'checking'}
          onAuthenticated={handleAuthenticated}
        />
        <Footer />
      </div>
    );
  }

  return (
    <div className="app">
      <Topbar />

      <motion.main
        className="app-main"
        animate={{ paddingTop: hasActivityHeader ? 64 : 184 }}
        transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {!hasActivityHeader ? (
            <motion.div
              key="launch-hero"
              className="app-hero"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            >
              <h1 className="app-hero-title">
                Researches validity of patent claims from prior art
              </h1>
              <motion.p
                className="app-hero-subtitle"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              >
                Try{' '}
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
              </motion.p>
            </motion.div>
          ) : (
            file && (
              <motion.div
                key="activity-hero"
                className="app-activity-hero"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              >
                <div className="app-activity-patent">
                  <span className="app-activity-patent-label">Current patent:</span>
                  <button
                    type="button"
                    className="app-activity-patent-file"
                    onClick={handleDownloadCurrentPatent}
                  >
                    {file.name}
                  </button>
                </div>
                <div className="app-activity-actions">
                  {phase === PHASE.COMPLETE ? (
                    <>
                      <Button tone="default" variant="solid" size="medium" onClick={resetApp}>
                        <RotateCcw size={16} aria-hidden="true" />
                        Restart
                      </Button>
                      <Button tone="contrast" variant="solid" size="medium" onClick={() => { void handleDownloadReport(); }}>
                        <Download size={16} aria-hidden="true" />
                        Download report
                      </Button>
                    </>
                  ) : (
                    <Button tone="default" variant="solid" size="medium" onClick={handleStopSearch}>
                      <CircleStop size={16} aria-hidden="true" />
                      Stop search
                    </Button>
                  )}
                </div>
              </motion.div>
            )
          )}
        </AnimatePresence>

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
                sourceCounts={sourcesRevealed ? displayedSourceCounts : undefined}
                recentSources={sourcesRevealed ? displayedRecentSources : undefined}
                synthSubtasks={synthSubtasks}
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
                sourceCounts={sourcesRevealed ? displayedSourceCounts : undefined}
                done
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
      </motion.main>

      <Footer />
    </div>
  );
}
