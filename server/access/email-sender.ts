import nodemailer from 'nodemailer'

import type { ServerConfig } from '../config.js'
import type { EmailCodeSender } from './types.js'

export function createConsoleEmailCodeSender(): EmailCodeSender {
  return {
    async sendCode({ code, expiresInMinutes, to }) {
      process.stdout.write(
        `[development email] ${to}: Nuqora Money code ${code}, expires in ${expiresInMinutes} minutes\n`,
      )
    },
    async verify() {
      return Promise.resolve()
    },
  }
}

export function createSmtpEmailCodeSender(
  config: Extract<ServerConfig['email'], { mode: 'smtp' }>,
): EmailCodeSender {
  const transporter = nodemailer.createTransport({
    auth: {
      pass: config.password,
      user: config.user,
    },
    host: config.host,
    port: config.port,
    requireTLS: !config.secure,
    secure: config.secure,
    tls: {
      minVersion: 'TLSv1.2',
      servername: config.host,
    },
  })

  return {
    async sendCode({ code, expiresInMinutes, to }) {
      await transporter.sendMail({
        disableFileAccess: true,
        disableUrlAccess: true,
        from: config.from,
        subject: 'Nuqora Money sign-in code',
        text: [
          `Your Nuqora Money sign-in code: ${code}`,
          `It expires in ${expiresInMinutes} minutes and can be used once.`,
          '',
          `Код для входа в Nuqora Money: ${code}`,
          `Он действует ${expiresInMinutes} минут и только один раз.`,
          '',
          'If you did not request this code, you can ignore this email.',
        ].join('\n'),
        to,
      })
    },
    async verify() {
      await transporter.verify()
    },
  }
}
