import { BaseMail } from '@adonisjs/mail'
import User from '#models/user'

export default class CredentialsNotification extends BaseMail {
  from = ''
  subject = 'Credentials Notification'

  constructor(
    private user: User,
    private password: string
  ) {
    super()
    this.from = 'info@aganoshop.com'
  }
  /**
   * The "prepare" method is called automatically when
   * the email is sent or queued.
   */
  prepare() {
    this.message.to(this.user.email).htmlView('emails/credentials', {
      user: this.user,
      password: this.password,
    })
  }
}
