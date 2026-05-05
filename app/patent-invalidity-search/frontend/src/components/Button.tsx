import React from 'react';
import './Button.css';

export type ButtonTone = 'brand' | 'critical' | 'contrast' | 'default';
export type ButtonVariant = 'solid' | 'outline' | 'ghost';
export type ButtonSize = 'tiny' | 'small' | 'medium' | 'large' | 'huge';

interface ButtonPropsBase
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  size?: ButtonSize;
  /** When true, renders as a square icon-only button. Pass `aria-label` for accessibility. */
  iconOnly?: boolean;
  children: React.ReactNode;
  className?: string;
}

/** Brand: solid only. Critical: solid or outline. Contrast/Default: solid, outline, or ghost. */
export type ButtonProps =
  | (ButtonPropsBase & { tone?: 'default'; variant?: 'solid' | 'outline' | 'ghost' })
  | (ButtonPropsBase & { tone: 'contrast'; variant?: 'solid' | 'outline' | 'ghost' })
  | (ButtonPropsBase & { tone: 'brand'; variant?: 'solid' })
  | (ButtonPropsBase & { tone: 'critical'; variant?: 'solid' | 'outline' });

export default function Button({
  tone = 'brand',
  variant = 'solid',
  size = 'medium',
  iconOnly = false,
  children,
  className = '',
  ...rest
}: ButtonProps): React.ReactElement {
  const classNames = [
    'btn',
    `btn--${tone}-${variant}`,
    `btn--${size}`,
    iconOnly && 'btn--icon-only',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={classNames} {...rest}>
      {children}
    </button>
  );
}
