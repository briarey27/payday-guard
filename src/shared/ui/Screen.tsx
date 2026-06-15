import type { PropsWithChildren, ReactNode } from 'react'

import { Eyebrow } from '@/shared/ui/Typography'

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
          <Eyebrow>{subtitle}</Eyebrow>
          <h2>{title}</h2>
        </div>
        {aside}
      </header>
      <div className="screen__content">{children}</div>
    </section>
  )
}
