import type { HTMLAttributes } from 'react'

export type BadgeVariant = 'neutral' | 'success' | 'error' | 'warning' | 'info'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variantClass: Record<BadgeVariant, string> = {
  neutral: 'badge-neutral',
  success: 'badge-success',
  error: 'badge-error',
  warning: 'badge-warning',
  info: 'badge-info',
}

export function Badge({ variant = 'neutral', className = '', ...props }: BadgeProps) {
  return <span className={`badge ${variantClass[variant]} ${className}`.trim()} {...props} />
}
