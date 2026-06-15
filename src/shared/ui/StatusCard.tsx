import { Text } from '@/shared/ui/Typography'

interface StatusCardProps {
  message: string
}

export function StatusCard({ message }: StatusCardProps) {
  return (
    <article className="card">
      <Text>{message}</Text>
    </article>
  )
}
