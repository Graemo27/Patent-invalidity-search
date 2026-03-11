import React, { useState } from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { Button } from '@youcom/design-system';
import './ClaimSelector.css';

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
    <div className="claim-selector">
      <p className="claim-selector__heading">
        For which claims, would you like to conduct an invalidity search?
      </p>

      <div className="claim-selector__list">
        {claims.map((claim) => {
          const isSelected = selected.has(claim.number);
          return (
            <button
              key={claim.number}
              onClick={() => toggle(claim.number)}
              className={`claim-selector__item${isSelected ? ' claim-selector__item--selected' : ''}`}
            >
              {isSelected ? (
                <div className="claim-selector__radio claim-selector__radio--checked">
                  <Check size={14} strokeWidth={3} />
                </div>
              ) : (
                <div className="claim-selector__radio" />
              )}
              <div className="claim-selector__content">
                <span className="claim-selector__claim-title">
                  Claim {claim.number}
                  {claim.type === 'dependent' && (
                    <span className="claim-selector__claim-parent">(Dependent on Claim {claim.parent_claim})</span>
                  )}
                </span>
                <span className="claim-selector__claim-text">{claim.text}</span>
              </div>
            </button>
          );
        })}

        <div className="claim-selector__footer">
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
