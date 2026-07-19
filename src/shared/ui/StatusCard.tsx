import { Card } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

interface StatusCardProps {
  message: string
}

export function StatusCard({ message }: StatusCardProps) {
  return (
    <Card>
      <Typography>{message}</Typography>
    </Card>
  )
}
