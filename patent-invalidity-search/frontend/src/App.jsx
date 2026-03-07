import { useState, useCallback } from 'react';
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
};

export default function App() {
  const [phase, setPhase] = useState(PHASE.UPLOAD);
  const [file, setFile] = useState(null);
  const [context, setContext] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [claims, setClaims] = useState([]);
  const [metadata, setMetadata] = useState(null);
  const [currentStep, setCurrentStep] = useState('');
  const [stepData, setStepData] = useState({});
  const [resultCount, setResultCount] = useState(0);
  const [report, setReport] = useState(null);
  const [strategy, setStrategy] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      // Upload
      const formData = new FormData();
      formData.append('file', file);
      const uploadResp = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!uploadResp.ok) throw new Error('Upload failed');
      const { session_id } = await uploadResp.json();
      setSessionId(session_id);

      // Analyze
      setPhase(PHASE.ANALYZING);
      setCurrentStep('analyzing');
      const analyzeResp = await fetch(`/api/analyze/${session_id}`, { method: 'POST' });
      if (!analyzeResp.ok) throw new Error('Analysis failed');
      const { metadata: meta, claims: parsedClaims } = await analyzeResp.json();
      setMetadata(meta);
      setClaims(parsedClaims);
      setPhase(PHASE.CLAIMS);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }, [file]);

  const handleClaimSubmit = useCallback(async (selectedClaims) => {
    setPhase(PHASE.SEARCHING);
    setCurrentStep('analyzing');
    setError(null);

    try {
      const resp = await fetch(`/api/search/${sessionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selected_claims: selectedClaims, context }),
      });

      if (!resp.ok) throw new Error('Search request failed');

      // Read SSE stream
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        let eventType = '';
        let eventData = '';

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
                  [data.step]: { elapsed: data.elapsed, message: data.message },
                }));
                if (data.result_count) setResultCount(data.result_count);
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
      setError(err.message);
    }
  }, [sessionId, context]);

  return (
    <div className="flex flex-col min-h-screen bg-bg-1">
      <Topbar />

      <main className="flex-1 flex flex-col items-center pt-[184px] pb-16 px-4">
        <div className="flex flex-col items-center max-w-[576px] text-center mb-14">
          <h1 className="text-[44px] font-semibold leading-[54px] text-fg-1" style={{ fontFamily: "'SF Pro Display', 'Lumen Sans', system-ui" }}>
            Patent Invalidity Search
          </h1>
          <p className="text-lg text-fg-2 leading-7 mt-4">
            Upload a patent or enter a valid application number from uspto.gov.
            Receive an industry-grade invalidity search table.
          </p>
        </div>

        <div className="flex flex-col items-center gap-5 w-full max-w-[790px]">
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
                stepData={{ analyzing: { elapsed: 4, message: 'Analyzed patent' } }}
                resultCount={0}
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
              />
              <ReportViewer loading={true} />
            </>
          )}

          {/* Complete phase */}
          {phase === PHASE.COMPLETE && (
            <>
              <WorkflowProgress
                currentStep="synthesizing"
                stepData={stepData}
                resultCount={resultCount}
              />
              <ReportViewer
                report={report}
                strategy={strategy}
                metadata={metadata}
                sessionId={sessionId}
                loading={false}
              />
            </>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 w-full text-sm text-red-700">
              {error}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
