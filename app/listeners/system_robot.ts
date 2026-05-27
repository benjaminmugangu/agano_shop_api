import RobotSystemEvent from '#events/robot_system'

export default class SystemRobot {
  handle({ event }: RobotSystemEvent) {
    event.callback()
  }
}
