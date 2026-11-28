import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'article' | 'div'
  title?: string
  titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  description?: string
  actions?: ReactNode
}

export function Card({
  as: Component = 'section',
  title,
  titleAs: TitleTag = 'h2',
  description,
  actions,
  className = '',
  children,
  ...props
}: CardProps) {
  const hasHeader = title || description || actions

  return (
    <Component className={`card p-5 sm:p-6 ${className}`.trim()} {...props}>
      {hasHeader ? (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            {title ? <TitleTag className="text-xl font-semibold">{title}</TitleTag> : null}
            {description ? <p className="text-sm text-[var(--muted)]">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </Component>
  )
}
