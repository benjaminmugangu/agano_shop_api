import emitter from '@adonisjs/core/services/emitter'
import RobotSystemEvent from '#events/robot_system'
import SenderEvent from '#events/sender'

emitter.listen(SenderEvent, [() => import('#listeners/sender')])
emitter.listen(RobotSystemEvent, [() => import('#listeners/system_robot')])
