import type { PropsWithChildren } from 'react'

export function Screen({ children }: PropsWithChildren) {
  return (
    <section className="screen">
      <div className="screen__content">{children}</div>
    </section>
  )
}
