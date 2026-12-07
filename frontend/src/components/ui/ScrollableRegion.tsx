import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'

export interface ScrollableRegionProps extends HTMLAttributes<HTMLDivElement> {
  label: string
  children?: ReactNode
}

/**
 * Região com rolagem horizontal que recebe foco de teclado apenas quando há
 * conteúdo excedente, atendendo à regra scrollable-region-focusable (WCAG 2.1).
 */
export function ScrollableRegion({ label, className = '', children, ...props }: ScrollableRegionProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [scrollable, setScrollable] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const update = () => {
      setScrollable(node.scrollWidth > node.clientWidth + 1)
    }

    update()

    const observer = new MutationObserver(update)
    observer.observe(node, { childList: true, subtree: true, characterData: true })
    window.addEventListener('resize', update)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <div
      ref={ref}
      className={className}
      role="region"
      aria-label={label}
      {...(scrollable ? { tabIndex: 0 } : {})}
      {...props}
    >
      {children}
    </div>
  )
}
