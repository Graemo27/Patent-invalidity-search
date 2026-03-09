import React, { useState } from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { Button } from '@youcom/design-system';

interface Claim {
  number: number;
  type: string;
  parent_claim?: number;
  text: string;
}

interface ClaimSelectorProps {
  claims: Claim[];
  onSubmit: (selected: number[]) => void;
}

export default function ClaimSelector({ claims, onSubmit }: ClaimSelectorProps) {
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const toggle = (num: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === claims.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(claims.map(c => c.number)));
    }
  };

  return (
    <div className="w-full max-w-[790px] flex flex-col gap-4">
      <p className="text-lg text-fg-1">
        For which claims, would you like to conduct an invalidity search?
      </p>

      <div className="flex flex-col gap-4">
        {claims.map((claim) => {
          const isSelected = selected.has(claim.number);
          return (
            <button
              key={claim.number}
              onClick={() => toggle(claim.number)}
              className={`flex gap-3 items-start p-4 rounded-2xl border text-left transition-colors ${
                isSelected
                  ? 'bg-brand-100 border-brand-a28'
                  : 'bg-bg-1 border-border-2 hover:border-border-3'
              }`}
            >
              {isSelected ? (
                <div className="size-5 rounded-full bg-bg-brand flex items-center justify-center shrink-0">
                  <Check size={14} className="text-white" strokeWidth={3} />
                </div>
              ) : (
                <div className="size-5 rounded-full border-2 border-border-3 bg-white shrink-0" />
              )}
              <div className="flex flex-col gap-1 flex-1 min-w-0">
                <span className="text-sm font-semibold text-fg-1">
                  Claim {claim.number}
                  {claim.type === 'dependent' && (
                    <span className="font-normal text-fg-2 ml-2">(Dependent on Claim {claim.parent_claim})</span>
                  )}
                </span>
                <span className="text-sm text-fg-1 whitespace-pre-wrap">{claim.text}</span>
              </div>
            </button>
          );
        })}

        <div className="flex items-center justify-between">
          <Button tone="default" variant="outline" size="sm" onClick={selectAll}>
            <CheckCheck size={16} />
            {selected.size === claims.length ? 'Deselect all' : 'Select all'}
          </Button>
          <Button
            tone="brand"
            size="sm"
            onClick={() => onSubmit([...selected])}
            disabled={selected.size === 0}
          >
            Submit
          </Button>
        </div>
      </div>
    </div>
  );
}
