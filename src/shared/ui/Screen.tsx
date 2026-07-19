import type { PropsWithChildren } from 'react'

interface ScreenProps extends PropsWithChildren {
  contentClassName?: string
}

export function Screen({ children, contentClassName }: ScreenProps) {
  return (
    <section className="screen">
      <div className={['screen__content', contentClassName].filter(Boolean).join(' ')}>{children}</div>
    </section>
  )
}
