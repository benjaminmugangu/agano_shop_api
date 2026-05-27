import CredentialsNotification from '#mails/credentials_notification'
import User from '#models/user'
import mail from '@adonisjs/mail/services/main'
import { Job } from '@rlanz/bull-queue'

interface CredentialMailJobPayload {
  user: User
  password: string
  // template: any
}

export default class CredentialMailJob extends Job {
  // This is the path to the file that is used to create the job
  static get $$filepath() {
    return import.meta.url
  }

  /**
   * Base Entry point
   */
  async handle(payload: CredentialMailJobPayload) {
    await mail.send(new CredentialsNotification(payload.user, payload.password))
  }

  /**
   * This is an optional method that gets called when the retries has exceeded and is marked failed.
   */
  async rescue(payload: CredentialMailJobPayload) {
    console.table(payload)
  }
}
