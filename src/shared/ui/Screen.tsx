import type { PropsWithChildren, ReactNode } from 'react'

interface ScreenProps extends PropsWithChildren {
  title: string
  subtitle: string
  aside?: ReactNode
}

export function Screen({ title, subtitle, aside, children }: ScreenProps) {
  return (
    <section className="screen">
      <header className="screen__header">
        <div>
          <p className="eyebrow">{subtitle}</p>
          <h2>{title}</h2>
        </div>
        {aside}
      </header>
      <div className="screen__content">{children}</div>
    </section>
  )
}
