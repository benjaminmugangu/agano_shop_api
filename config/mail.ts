import env from '#start/env'
import { defineConfig, transports } from '@adonisjs/mail'

const mailConfig = defineConfig({
  default: 'smtp',

  /**
   * The mailers object can be used to configure multiple mailers
   * each using a different transport or same transport with different
   * options.
   */
  mailers: {
    smtp: transports.smtp({
      host: env.get('SMTP_HOST'),
      port: env.get('SMTP_PORT'),
      secure: false, // port 587 = STARTTLS (not SSL)

      auth: {
        type: 'login',
        user: (env.get('SMTP_USER') || env.get('SMTP_USERNAME'))!,
        pass: env.get('SMTP_PASSWORD')!,
      },

      tls: {
        rejectUnauthorized: false, // accept self-signed certs from shared hosting
      },

      requireTLS: true,

      pool: false,
      maxConnections: 5,
      maxMessages: 100,
    }),
  },
})

export default mailConfig

declare module '@adonisjs/mail/types' {
  export interface MailersList extends InferMailers<typeof mailConfig> {}
}
