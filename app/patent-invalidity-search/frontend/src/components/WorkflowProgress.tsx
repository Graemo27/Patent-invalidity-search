import React, { useState } from 'react';
import { FileText, Brain, Search, Scale, AlignLeft, ChevronDown } from 'lucide-react';
import Button from './Button';
import './WorkflowProgress.css';

interface StepDatum {
  elapsed?: number;
  message?: string;
}

interface WorkflowProgressProps {
  currentStep: string;
  stepData: Record<string, StepDatum>;
  resultCount: number;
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

export default function WorkflowProgress({ currentStep, stepData, resultCount, done, paused, onReset }: WorkflowProgressProps) {
  const [expanded, setExpanded] = useState(true);
  const currentIdx = STEPS.findIndex(s => s.key === currentStep);
  const hasVisibleSteps = currentIdx >= 0;
  const totalElapsed = done
    ? Object.values(stepData).reduce((sum, d) => sum + (d.elapsed ?? 0), 0)
    : 0;

  const collapsed = done && !expanded;

  return (
    <div className="workflow-progress">
      <div className={`workflow-card${collapsed ? ' workflow-card--collapsed' : ''}`}>
        <div className="workflow-steps">
          {/* Working / Worked header */}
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
            {done && onReset && (
              <Button tone="contrast" variant="outline" size="sm" onClick={onReset}>
                Try Another?
              </Button>
            )}
          </div>

          {!collapsed && (
            <>
              {hasVisibleSteps && <div className="workflow-line-wrap"><div className="workflow-line" /></div>}

              {STEPS.map((step, i) => {
                const Icon = step.icon;
                const isDone = i < currentIdx;
                const isFuture = i > currentIdx;

                if (isFuture) return null;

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

                return (
                  <div key={step.key}>
                    <div className="workflow-row">
                      <Icon size={16} className="workflow-icon" />
                      <div className="workflow-row-inner">
                        <span className={`workflow-label${isActive ? ' workflow-label--shimmer' : ''}`}>{label}</span>
                        {step.key === 'searching' && resultCount > 0 && (
                          <span className="workflow-label workflow-result-count">{resultCount} results</span>
                        )}
                      </div>
                    </div>
                    {!isLastVisible && <div className="workflow-line-wrap"><div className="workflow-line" /></div>}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>

    </div>
  );
}
