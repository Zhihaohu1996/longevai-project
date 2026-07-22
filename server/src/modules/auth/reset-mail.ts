/**
 * Shared "set / reset your password" mailer. Both the forgot-password flow and
 * new-account provisioning need to send a single-use link that lands the user
 * on /reset-password; only the copy differs (welcome vs. reset).
 *
 * The link base comes ONLY from validated env (never request headers), and the
 * token is bound to the user's current password hash — single-use, and an
 * invited user who never sets a password can always recover via forgot-password.
 */
import type { Language } from '@prisma/client'
import { env } from '../../config/env.js'
import { sendMail } from '../../lib/mailer/index.js'
import { signResetToken } from './tokens.js'

export interface PasswordLinkUser {
  id: string
  orgId: string
  email: string
  fullName: string
  language: Language
  passwordHash: string
}

export async function sendPasswordLink(user: PasswordLinkUser, kind: 'invite' | 'reset'): Promise<void> {
  const token = await signResetToken(user.id, user.passwordHash)
  const link = `${env.APP_BASE_URL}/reset-password?token=${token}`
  const es = user.language === 'ES'

  const subject =
    kind === 'invite'
      ? es
        ? 'Bienvenido a LongevAi — configure su contraseña'
        : 'Welcome to LongevAi — set your password'
      : es
        ? 'Restablecer su contraseña — LongevAi'
        : 'Reset your password — LongevAi'

  const text =
    kind === 'invite'
      ? es
        ? `Hola ${user.fullName},\n\nSe creó una cuenta para usted en LongevAi. Configure su contraseña con el siguiente enlace (válido 30 minutos):\n\n${link}\n\nSi el enlace expira, use "¿Olvidó su contraseña?" en la pantalla de inicio de sesión.\n\n— Equipo LongevAi`
        : `Hi ${user.fullName},\n\nAn account was created for you on LongevAi. Set your password using the link below (valid 30 minutes):\n\n${link}\n\nIf the link expires, use "Forgot password?" on the sign-in screen.\n\n— LongevAi Team`
      : es
        ? `Hola ${user.fullName},\n\nRecibimos una solicitud para restablecer su contraseña. Abra el siguiente enlace (válido 30 minutos):\n\n${link}\n\nSi usted no lo solicitó, ignore este correo; su contraseña no cambiará.\n\n— Equipo LongevAi`
        : `Hi ${user.fullName},\n\nWe received a request to reset your password. Open the link below (valid 30 minutes):\n\n${link}\n\nIf you didn't request this, ignore this email; your password won't change.\n\n— LongevAi Team`

  await sendMail(
    user.orgId,
    { to: user.email, subject, text, meta: { kind: kind === 'invite' ? 'account-invite' : 'password-reset', userId: user.id } },
    null,
  )
}
