import React, { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import WorkflowProgress from './components/WorkflowProgress';

const MOCK_SOURCES: Array<{ db: string; url: string; title: string }> = [
  { db: 'google_patents', url: 'https://patents.google.com/patent/US10234567B2', title: 'LED thermal management system' },
  { db: 'uspto',          url: 'https://patents.uspto.gov/patent/US9876543',     title: 'Portable lighting apparatus' },
  { db: 'scholarly',      url: 'https://scholar.google.com/scholar?q=thermal+management', title: 'Thermal management in LED systems' },
  { db: 'google_patents', url: 'https://patents.google.com/patent/US11223344A1', title: 'Heat dissipation in compact devices' },
  { db: 'pct_wipo',       url: 'https://patents.google.com/patent/WO2019123456A1', title: 'International patent WO2019123456' },
  { db: 'uspto',          url: 'https://patents.uspto.gov/patent/US8765432',     title: 'Illumination device with cooling' },
  { db: 'google_patents', url: 'https://patents.google.com/patent/US10987654B1', title: 'Modular lighting assembly' },
  { db: 'scholarly',      url: 'https://scholar.google.com/scholar?q=LED+efficiency', title: 'LED efficiency survey' },
  { db: 'pct_wipo',       url: 'https://www.wipo.int/patentscope/search/en/WO2020654321', title: 'WIPO PCT application' },
  { db: 'google_patents', url: 'https://patents.google.com/patent/US9112233A2',  title: 'Compact flashlight design' },
  { db: 'uspto',          url: 'https://patents.uspto.gov/patent/US7654321',     title: 'Battery-powered torch' },
  { db: 'scholarly',      url: 'https://scholar.google.com/scholar?q=optical+lens+design', title: 'Optical lens optimization' },
];

function PreviewApp() {
  const [sourceCounts, setSourceCounts] = useState<Record<string, number>>({});
  const [recentSources, setRecentSources] = useState<Record<string, { title: string; url: string }>>({});
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (idx >= MOCK_SOURCES.length) return;
    const t = setTimeout(() => {
      const s = MOCK_SOURCES[idx];
      setSourceCounts(prev => ({ ...prev, [s.db]: (prev[s.db] ?? 0) + 1 }));
      setRecentSources(prev => ({ ...prev, [s.db]: { title: s.title, url: s.url } }));
      setIdx(i => i + 1);
    }, 800);
    return () => clearTimeout(t);
  }, [idx]);

  const stepData = {
    analyzing: { elapsed: 4 },
    thinking: { elapsed: 8 },
    searching: { message: 'Searching for prior art...' },
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-base)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
      <div style={{ width: '100%', maxWidth: '790px' }}>
        <WorkflowProgress
          currentStep="searching"
          stepData={stepData}
          resultCount={0}
          sourceCounts={sourceCounts}
          recentSources={recentSources}
        />
      </div>
    </div>
  );
}

createRoot(document.getElementById('preview-root')!).render(
  <StrictMode>
    <PreviewApp />
  </StrictMode>
);
