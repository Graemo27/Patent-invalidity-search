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
  { key: 'analyzing', icon: FileText, label: 'Analyzing patent', completedLabel: 'Analyzed patent' },
  { key: 'thinking', icon: Brain, label: 'Determining search strategy', completedLabel: 'Determined search strategy' },
  { key: 'searching', icon: Search, label: 'Searching for prior art', completedLabel: 'Searched for prior art' },
  { key: 'determining', icon: Scale, label: 'Determining §102 and §103 candidates', completedLabel: 'Determined §102 and §103 candidates' },
  { key: 'synthesizing', icon: AlignLeft, label: 'Synthesizing and responding', completedLabel: 'Synthesized and responded' },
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
  const showStaticLogo = Boolean(done || paused);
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
                    {!showStaticLogo && <span className="workflow-you-icon" aria-hidden="true" />}
                    {showStaticLogo && <span className="workflow-static-logo" aria-hidden="true" />}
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
            const isComplete = done || i < currentIdx || stepData?.[step.key]?.elapsed !== undefined;
            const isLastVisible = i === currentIdx;
                const elapsed = stepData?.[step.key]?.elapsed;
                let label = step.label;
                if (isComplete) {
                  label = elapsed !== undefined
                    ? `${step.completedLabel} for ${formatDuration(elapsed)}`
                    : step.completedLabel;
                }

                const isActive = isLastVisible && !isComplete && !paused;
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
