interface StatusCardProps {
  message: string
}

export function StatusCard({ message }: StatusCardProps) {
  return (
    <article className="card">
      <p>{message}</p>
    </article>
  )
}
