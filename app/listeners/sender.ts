// import SendService from '#services/sender.service'
import SenderEvent from '#events/sender'
import { inject } from '@adonisjs/core'
import { SEND_EMAIL } from '#utils/types'
import SendService from '#services/sender.service'

@inject()
export default class Sender {
  constructor(private sender_service: SendService) {}

  async handle({ event }: SenderEvent) {
    // Send email
    switch (event.type) {
      case 'email':
        await this.sender_service.email(event.payload as SEND_EMAIL<unknown>)
        break
      case 'sms':
        // sender_service.sms(event.payload)
        break
    }
  }
}
