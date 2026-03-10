import React from 'react';
import { FileText, Brain, Search, Scale, AlignLeft, Loader2 } from 'lucide-react';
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
}

const STEPS = [
  { key: 'analyzing', icon: FileText, label: 'Analyzing patent' },
  { key: 'thinking', icon: Brain, label: 'Determining search strategy' },
  { key: 'searching', icon: Search, label: 'Searching for prior art' },
  { key: 'determining', icon: Scale, label: 'Determining §102 and §103 candidates' },
  { key: 'synthesizing', icon: AlignLeft, label: 'Synthesizing and responding' },
];

export default function WorkflowProgress({ currentStep, stepData, resultCount, done }: WorkflowProgressProps) {
  const currentIdx = STEPS.findIndex(s => s.key === currentStep);
  const hasVisibleSteps = currentIdx >= 0;
  const totalElapsed = done
    ? Object.values(stepData).reduce((sum, d) => sum + (d.elapsed ?? 0), 0)
    : 0;

  return (
    <div className="workflow-progress">
      <div className="workflow-card">
        <div className="workflow-steps">
          {/* Working / Worked header */}
          <div className="workflow-row">
            {!done && <Loader2 size={16} className="workflow-spinner" />}
            <span className="workflow-label">
              {done ? `Worked for ${totalElapsed}s` : 'Working...'}
            </span>
          </div>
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
              label = `${step.label} for ${elapsed}s`;
            }

            return (
              <div key={step.key}>
                <div className="workflow-row">
                  <Icon size={16} className="workflow-icon" />
                  <div className="workflow-row-inner">
                    <span className="workflow-label">{label}</span>
                    {step.key === 'searching' && resultCount > 0 && (
                      <span className="workflow-label workflow-result-count">{resultCount} results</span>
                    )}
                  </div>
                </div>
                {!isLastVisible && <div className="workflow-line-wrap"><div className="workflow-line" /></div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
