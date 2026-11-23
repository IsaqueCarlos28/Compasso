import type { HTMLAttributes, ReactNode } from 'react'

export type NoticeVariant = 'info' | 'success' | 'error' | 'warning'
export type NoticeLive = 'off' | 'polite' | 'assertive'

export interface NoticeProps extends HTMLAttributes<HTMLDivElement> {
  variant?: NoticeVariant
  title?: string
  children?: ReactNode
  /**
   * Controla anúncio por leitores de tela. Padrão "off" para avisos estáticos.
   * Use "polite" ou "assertive" apenas para mensagens dinâmicas.
   */
  live?: NoticeLive
}

const variantClass: Record<NoticeVariant, string> = {
  info: 'notice-info',
  success: 'notice-success',
  error: 'notice-error',
  warning: 'notice-warning',
}

export function Notice({
  variant = 'info',
  title,
  className = '',
  children,
  live = 'off',
  ...props
}: NoticeProps) {
  const role = live === 'assertive' ? 'alert' : live === 'polite' ? 'status' : undefined

  return (
    <div className={`notice ${variantClass[variant]} ${className}`.trim()} role={role} {...props}>
      {title ? <p className="font-bold text-[var(--ink)]">{title}</p> : null}
      {children ? <div className={title ? 'mt-1 text-sm' : 'text-sm'}>{children}</div> : null}
    </div>
  )
}
