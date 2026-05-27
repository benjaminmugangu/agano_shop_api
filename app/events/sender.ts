import { SENDER } from '#utils/types'
import { BaseEvent } from '@adonisjs/core/events'

export default class Sender extends BaseEvent {
  /**
   * Accept event data as constructor parameters
   */
  constructor(public event: SENDER) {
    super()
  }
}
