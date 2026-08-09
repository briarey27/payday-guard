import nodemailer from 'nodemailer'

import type { ServerConfig } from '../config.js'
import type { AccessEmailSender } from './types.js'

export function createConsoleAccessEmailSender(): AccessEmailSender {
  return {
    async sendCode({ code, expiresInMinutes, to }) {
      process.stdout.write(
        `[development email] ${to}: Nuqora Money code ${code}, expires in ${expiresInMinutes} minutes\n`,
      )
    },
    async sendPlusBetaRequest({ requestedAt, user }) {
      process.stdout.write(
        `[development email] Plus beta requested by verified account ${user.email} (${user.id}) at ${requestedAt.toISOString()}\n`,
      )
    },
    async verify() {
      return Promise.resolve()
    },
  }
}

export function createSmtpAccessEmailSender(
  config: Extract<ServerConfig['email'], { mode: 'smtp' }>,
): AccessEmailSender {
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
    async sendPlusBetaRequest({ requestedAt, user }) {
      await transporter.sendMail({
        disableFileAccess: true,
        disableUrlAccess: true,
        from: config.from,
        subject: 'Nuqora: новый запрос на Plus beta',
        text: [
          'Пользователь с подтверждённой почтой запросил Plus для тестирования.',
          '',
          `Email: ${user.email}`,
          `User ID: ${user.id}`,
          `Время запроса: ${requestedAt.toISOString()}`,
          '',
          'После ручной выдачи попросите пользователя нажать «Проверить доступ» в приложении.',
        ].join('\n'),
        to: config.plusBetaRequestTo,
      })
    },
    async verify() {
      await transporter.verify()
    },
  }
}
