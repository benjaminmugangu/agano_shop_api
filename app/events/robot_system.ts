import { ROBOT_SYSTEM } from '#utils/types'
import { BaseEvent } from '@adonisjs/core/events'

export default class RobotSystem extends BaseEvent {
  /**
   * Accept event data as constructor parameters
   */
  constructor(public event: ROBOT_SYSTEM) {
    super()
  }
}
