import React from 'react';
import { CalculationStep } from '../../core/types';

interface StepViewerProps {
  title?: string;
  steps: CalculationStep[];
  visibleCount?: number;
}

export const StepViewer: React.FC<StepViewerProps> = ({
  title = '计算步骤与原理解释',
  steps,
  visibleCount,
}) => {
  const shown = visibleCount !== undefined ? steps.slice(0, visibleCount) : steps;

  return (
    <div className="panel">
      <div className="panel-header">
        <h3 className="panel-title">{title}</h3>
        <span className="badge badge-info">{shown.length} / {steps.length} 步</span>
      </div>
      <div className="step-list">
        {shown.map((step, idx) => (
          <div
            key={`${step.title}-${idx}`}
            className={`step-card ${step.highlight ? `hl-${step.highlight}` : ''}`}
          >
            <div className="step-title">{step.title}</div>
            <div className="step-detail">{step.detail}</div>
            {step.formula && <div className="step-code">{step.formula}</div>}
            {step.bits && <div className="step-code">{step.bits}</div>}
          </div>
        ))}
      </div>
    </div>
  );
};
