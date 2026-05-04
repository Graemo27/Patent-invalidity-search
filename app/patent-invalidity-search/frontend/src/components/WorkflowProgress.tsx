import React, { useState } from 'react';
import { FileText, Brain, Search, Scale, AlignLeft, ChevronDown, Check, Loader2 } from 'lucide-react';
import Button from './Button';
import './WorkflowProgress.css';

interface StepDatum {
  elapsed?: number;
  message?: string;
}

interface SynthSubtask {
  label?: string;
  status: 'running' | 'done';
}

interface WorkflowProgressProps {
  currentStep: string;
  stepData: Record<string, StepDatum>;
  resultCount: number;
  sourceCounts?: Record<string, number>;
  recentSources?: Record<string, { title: string; url: string }>;
  synthSubtasks?: Record<string, SynthSubtask>;
  done?: boolean;
  paused?: boolean;
  onReset?: () => void;
}

const STEPS = [
  { key: 'analyzing', icon: FileText, label: 'Analyzing patent' },
  { key: 'thinking', icon: Brain, label: 'Determining search strategy' },
  { key: 'searching', icon: Search, label: 'Searching for prior art' },
  { key: 'determining', icon: Scale, label: 'Determining §102 and §103 candidates' },
  { key: 'synthesizing', icon: AlignLeft, label: 'Synthesizing and responding' },
];

function formatDuration(seconds: number): string {
  if (seconds >= 60) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return s > 0 ? `${m}m ${s}s` : `${m}m`;
  }
  return `${seconds}s`;
}

const DB_SOURCES = [
  { key: 'google_patents', label: 'Google Patents',                   favicon: '/favicons/google-patents.png' },
  { key: 'uspto',          label: 'USPTO (USA)',                      favicon: '/favicons/uspto.png' },
  { key: 'pct_wipo',       label: 'PCT (WIPO)',                       favicon: '/favicons/wipo.png' },
  { key: 'scholarly',      label: 'Scholarly & Technical Literature', favicon: '/favicons/scholarly.png' },
];

export default function WorkflowProgress({ currentStep, stepData, resultCount, sourceCounts, recentSources, synthSubtasks, done, paused, onReset }: WorkflowProgressProps) {
  const [expanded, setExpanded] = useState(true);
  const currentIdx = STEPS.findIndex(s => s.key === currentStep);
  const hasVisibleSteps = currentIdx >= 0;
  const totalElapsed = done
    ? Object.values(stepData).reduce((sum, d) => sum + (d.elapsed ?? 0), 0)
    : 0;

  const collapsed = done && !expanded;
  const visibleSteps = STEPS.filter((_, i) => i <= currentIdx);

  return (
    <div className="workflow-progress">
      <div className={`workflow-card${collapsed ? ' workflow-card--collapsed' : ''}`}>
        {done && onReset && (
          <Button className="workflow-reset-btn" tone="contrast" variant="outline" size="small" onClick={onReset}>
            Try Another?
          </Button>
        )}
        <div className="workflow-steps">
          {['header', ...visibleSteps.map(step => step.key)].map(itemKey => {
            if (itemKey === 'header') {
              return (
                <div key="header">
                  <div className="workflow-row">
                    {!done && <span className="workflow-you-icon" aria-hidden="true" />}
                    {done && (
                      <svg className="workflow-done-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M6.76758 0.302403C7.53959 -0.100862 8.45939 -0.10074 9.23145 0.302403L14.5654 3.09049C15.4471 3.55138 16 4.466 16 5.46354V7.53971H12.3193C10.1985 7.53949 8.47969 5.81666 8.47949 3.6901V1.92447H7.51953V3.6901C7.51933 5.81679 5.80069 7.53971 3.67969 7.53971H1.91992V8.5026H3.67969C5.80082 8.5026 7.51953 10.2274 7.51953 12.3532V16.0006C7.2606 15.9527 7.00741 15.8664 6.76758 15.7419L1.43457 12.9528C0.552813 12.4925 7.0505e-05 11.5773 0 10.5797V5.46354C9.80643e-05 4.46611 0.552944 3.55187 1.43457 3.09049L6.76758 0.302403ZM15.999 8.5026V10.5797C15.999 11.5774 15.4464 12.4925 14.5645 12.9528L9.23145 15.7419C8.99164 15.8658 8.73839 15.9528 8.47949 16.0006V12.3532C8.47949 10.2274 10.1982 8.5026 12.3193 8.5026H15.999Z" fill="currentColor"/>
                      </svg>
                    )}
                    <div
                      className={`workflow-header-left${done ? ' workflow-row--toggle' : ''}`}
                      onClick={done ? () => setExpanded(prev => !prev) : undefined}
                    >
                      <span className="workflow-label">
                        {done ? `Worked for ${formatDuration(totalElapsed)}` : 'Working...'}
                      </span>
                      {done && (
                        <ChevronDown size={16} className={`workflow-chevron${expanded ? ' workflow-chevron--open' : ''}`} />
                      )}
                    </div>
                  </div>
                  {!collapsed && hasVisibleSteps && <div className="workflow-line-wrap"><div className="workflow-line" /></div>}
                </div>
              );
            }

            if (collapsed) return null;
            const step = STEPS.find(s => s.key === itemKey);
            if (!step) return null;
            const i = STEPS.findIndex(s => s.key === itemKey);
            const Icon = step.icon;
            const isDone = i < currentIdx;
            const isLastVisible = i === currentIdx;
                const elapsed = stepData?.[step.key]?.elapsed;
                let label = step.label;
                if (isDone && elapsed) {
                  label = `${step.label} for ${formatDuration(elapsed)}`;
                }

                const isActive = isLastVisible && !done && !paused;
                if (isLastVisible && paused) {
                  label = `${step.label} — paused`;
                }

                const showDbList = step.key === 'searching' && isActive && sourceCounts && Object.keys(sourceCounts).length > 0;
                const showSynthList = step.key === 'determining' && isActive && synthSubtasks && Object.keys(synthSubtasks).length > 0;

                // Top 3 databases shown as stacked favicons next to
                // "{N} results" once the searching step completes. Google
                // Patents is always pinned as the first favicon (per design),
                // even if it returned no sources; the remaining two slots
                // are filled by the other databases ranked by source count.
                const topDbs = step.key === 'searching' && !isActive && sourceCounts
                  ? (() => {
                      const google = DB_SOURCES.find(d => d.key === 'google_patents');
                      const others = DB_SOURCES
                        .filter(d => d.key !== 'google_patents')
                        .map(d => ({ ...d, count: sourceCounts[d.key] ?? 0 }))
                        .filter(d => d.count > 0)
                        .sort((a, b) => b.count - a.count)
                        .slice(0, 2);
                      return google ? [google, ...others] : others;
                    })()
                  : [];

            return (
              <div key={step.key}>
                    <div className="workflow-row">
                      <Icon size={16} className="workflow-icon" />
                      <div className="workflow-row-inner">
                        <span className={`workflow-label${isActive ? ' workflow-label--shimmer' : ''}`}>{label}</span>
                        {step.key === 'searching' && resultCount > 0 && !isActive && (
                          <span className="workflow-label workflow-result-count">{resultCount} results</span>
                        )}
                        {topDbs.length > 0 && (
                          <span className="workflow-top-favicons" aria-hidden="true">
                            {topDbs.map(db => (
                              <img
                                key={db.key}
                                className="workflow-top-favicon"
                                src={db.favicon}
                                alt=""
                                width={16}
                                height={16}
                              />
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                    {showDbList && (
                      <div className="workflow-db-list">
                        {DB_SOURCES.filter(db => (sourceCounts?.[db.key] ?? 0) > 0).map(db => {
                          const count = sourceCounts?.[db.key] ?? 0;
                          const recent = recentSources?.[db.key];
                          // Show hostname + path (e.g. patents.google.com/patent/US20180209628A1)
                          // so the user can see which specific document is being analyzed.
                          // CSS truncates with ellipsis.
                          const displayUrl = recent?.url
                            ? recent.url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
                            : null;
                          return (
                            <div key={db.key} className="workflow-db-item">
                              <div className="workflow-db-bullet-wrap">
                                  <svg className="workflow-db-bullet" xmlns="http://www.w3.org/2000/svg" width="4" height="4" viewBox="0 0 4 4" fill="none" aria-hidden="true"><circle cx="2" cy="2" r="2" fill="currentColor"/></svg>
                                  <div className="workflow-db-line-fill"></div>
                                </div>
                              <div className="workflow-db-item-inner">
                                <div className="workflow-db-header">
                                  <span className="workflow-db-label">{db.label}</span>
                                </div>
                                <div className="workflow-db-detail">
                                  <span className="workflow-db-count">Analyzing {count} {count === 1 ? 'source' : 'sources'}...</span>
                                  {recent?.url && (
                                    <span key={recent.url} className="workflow-db-source workflow-db-source--animate">
                                      <img className="workflow-db-favicon" src={db.favicon} alt="" aria-hidden="true" width={16} height={16} />
                                      <span className="workflow-db-url">{displayUrl}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {showSynthList && (
                      <div className="workflow-synth-list">
                        {Object.entries(synthSubtasks!).map(([key, task]) => (
                          <div key={key} className="workflow-synth-item">
                            <div className="workflow-db-bullet-wrap">
                              <svg className="workflow-db-bullet" xmlns="http://www.w3.org/2000/svg" width="4" height="4" viewBox="0 0 4 4" fill="none" aria-hidden="true"><circle cx="2" cy="2" r="2" fill="currentColor"/></svg>
                              <div className="workflow-db-line-fill"></div>
                            </div>
                            <div className="workflow-synth-item-inner">
                              {task.status === 'done' ? (
                                <Check size={14} className="workflow-synth-icon workflow-synth-icon--done" aria-hidden="true" />
                              ) : (
                                <Loader2 size={14} className="workflow-synth-icon workflow-synth-icon--running" aria-hidden="true" />
                              )}
                              <span className={`workflow-synth-label${task.status === 'running' ? ' workflow-synth-label--running' : ''}`}>
                                {task.label ?? key}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {!isLastVisible && <div className="workflow-line-wrap"><div className="workflow-line" /></div>}
                  </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
