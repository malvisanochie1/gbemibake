import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils/format';

const CONTROL_CLASSES =
  'mt-2 w-full rounded-2xl border border-berry-500/15 bg-white px-4 py-3.5 text-base text-berry-950 outline-none transition-colors duration-300 placeholder:text-berry-900/35 focus:border-berry-500 focus:ring-4 focus:ring-berry-500/10';

interface FieldShellProps {
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}

function FieldShell({ label, hint, optional, children, className }: FieldShellProps) {
  return (
    <label className={cn('block', className)}>
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-semibold text-berry-950">{label}</span>
        {optional ? (
          <span className="text-xs font-semibold text-berry-900/45">Optional</span>
        ) : null}
      </span>
      {children}
      {hint ? <span className="mt-1.5 block text-sm text-berry-900/55">{hint}</span> : null}
    </label>
  );
}

type TextFieldProps = Omit<FieldShellProps, 'children'> & ComponentProps<'input'>;

export function TextField({ label, hint, optional, className, ...input }: TextFieldProps) {
  return (
    <FieldShell label={label} hint={hint} optional={optional} className={className}>
      <input {...input} className={CONTROL_CLASSES} />
    </FieldShell>
  );
}

type TextAreaFieldProps = Omit<FieldShellProps, 'children'> & ComponentProps<'textarea'>;

export function TextAreaField({
  label,
  hint,
  optional,
  className,
  ...textarea
}: TextAreaFieldProps) {
  return (
    <FieldShell label={label} hint={hint} optional={optional} className={className}>
      <textarea {...textarea} className={cn(CONTROL_CLASSES, 'resize-none')} />
    </FieldShell>
  );
}
