import type { BadgeVariant } from '@/components/atoms/badge/types/badge.types'
import type { InviteEmailStatus } from '@/types/beta-access.types'

interface InviteEmailBadge {
  label: string
  variant: BadgeVariant
}

const INVITE_EMAIL_BADGES: Record<InviteEmailStatus, InviteEmailBadge> = {
  sent: { label: 'Correo enviado', variant: 'success' },
  failed: { label: 'No se pudo enviar el correo', variant: 'danger' },
  skipped: { label: 'Envío de correo desactivado', variant: 'default' }
}

const NEVER_SENT: InviteEmailBadge = { label: 'Sin envío todavía', variant: 'warning' }

/** Label and badge color for the last invitation email attempt */
export const getInviteEmailBadge = (status: InviteEmailStatus | null): InviteEmailBadge =>
  status ? INVITE_EMAIL_BADGES[status] : NEVER_SENT
