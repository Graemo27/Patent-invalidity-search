import { FileText, Brain, Search, Scale, AlignLeft, Loader2 } from 'lucide-react';

interface StepDatum {
  elapsed?: number;
  message?: string;
}

interface WorkflowProgressProps {
  currentStep: string;
  stepData: Record<string, StepDatum>;
  resultCount: number;
}

const STEPS = [
  { key: 'analyzing', icon: FileText, label: 'Analyzing patent' },
  { key: 'thinking', icon: Brain, label: 'Determining search strategy' },
  { key: 'searching', icon: Search, label: 'Searching for prior art' },
  { key: 'determining', icon: Scale, label: 'Determining §102 and §103 candidates' },
  { key: 'synthesizing', icon: AlignLeft, label: 'Synthesizing and responding' },
];

export default function WorkflowProgress({ currentStep, stepData, resultCount }: WorkflowProgressProps) {
  const currentIdx = STEPS.findIndex(s => s.key === currentStep);

  return (
    <div className="w-full max-w-[790px]">
      <div className="bg-bg-1 border border-border-3 rounded-[28px] shadow-[0px_8px_22px_0px_rgba(149,157,165,0.12)] p-5">
        <div className="flex flex-col gap-1">
          {/* Working header */}
          <div className="flex gap-4 items-center">
            <Loader2 size={16} className="text-fg-2 animate-spin" />
            <span className="text-base text-fg-2">Working...</span>
          </div>
          <div className="flex items-start">
            <div className="flex flex-col items-center px-2 w-4">
              <div className="w-px flex-1 bg-border-3 min-h-[12px]" />
            </div>
          </div>

          {STEPS.map((step, i) => {
            const Icon = step.icon;
            const isDone = i < currentIdx;
            const isFuture = i > currentIdx;

            if (isFuture) return null;

            const elapsed = stepData?.[step.key]?.elapsed;
            let label = step.label;
            if (isDone && elapsed) {
              label = `${step.label} for ${elapsed}s`;
            }

            return (
              <div key={step.key}>
                <div className="flex gap-4 items-center w-full">
                  <div className="flex items-center shrink-0">
                    <Icon size={16} className="text-fg-2" />
                  </div>
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-base text-fg-2 whitespace-nowrap">{label}</span>
                    {step.key === 'searching' && resultCount > 0 && (
                      <span className="text-base text-fg-2 ml-auto">{resultCount} results</span>
                    )}
                  </div>
                </div>
                {i < STEPS.length - 1 && !isFuture && (
                  <div className="flex items-start">
                    <div className="flex flex-col items-center px-2 w-4">
                      <div className="w-px flex-1 bg-border-3 min-h-[12px]" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
