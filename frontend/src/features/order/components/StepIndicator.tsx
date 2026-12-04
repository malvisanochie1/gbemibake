import { Check } from 'lucide-react';

import { STEPS, type StepId } from '@/features/order/order-draft';
import { cn } from '@/lib/utils/format';

interface StepIndicatorProps {
  current: StepId;
  completed: StepId[];
  onSelect: (step: StepId) => void;
}

export function StepIndicator({ current, completed, onSelect }: StepIndicatorProps) {
  const currentIndex = STEPS.findIndex((step) => step.id === current);

  return (
    <ol className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Order steps">
      {STEPS.map((step, index) => {
        const isDone = completed.includes(step.id) && index < currentIndex;
        const isCurrent = step.id === current;
        const isReachable =
          index <= currentIndex || completed.includes(STEPS[index - 1]?.id ?? 'treats');
        return (
          <li key={step.id}>
            <button
              type="button"
              disabled={!isReachable}
              onClick={() => onSelect(step.id)}
              aria-current={isCurrent ? 'step' : undefined}
              className="group flex w-full flex-col gap-2 text-left disabled:cursor-not-allowed"
            >
              <span
                className={cn(
                  'h-1.5 rounded-full transition-colors duration-500',
                  isCurrent || isDone ? 'bg-berry-500' : 'bg-berry-900/10',
                )}
              />
              <span
                className={cn(
                  'flex items-center gap-1.5 text-xs font-bold tracking-wide sm:text-sm',
                  isCurrent ? 'text-berry-950' : 'text-berry-900/45',
                )}
              >
                {isDone ? <Check className="size-3.5 text-berry-500" strokeWidth={3} /> : null}
                {step.label}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
