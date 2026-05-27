import { CommandOptions } from '@adonisjs/core/types/ace'
import { BaseCommand } from '@adonisjs/core/ace'
import CmdService from '#services/cmd.service'
import { inject } from '@adonisjs/core'

export default class Config extends BaseCommand {
  static commandName = 'config'
  static description = 'Configurer les utilisateurs et rôles de l application'

  static options: CommandOptions = {
    startApp: true,
    staysAlive: true,
  }

  @inject()
  async run(service: CmdService) {
    try {
      const type = await this.prompt.choice('Choose the type of configuration :', [
        'user',
        'role',
        'smtp',
        'module',
        'fix_wallet',
      ])

      switch (type) {
        case 'user':
          await service.configure_user(this.prompt)
          break
        case 'role':
          await service.configure_role(this.prompt)
          break
        case 'module':
          await service.configure_module(this.prompt)
          break
        case 'fix_wallet':
          await service.fix_wallet(this.prompt)
          break
        default:
          this.logger.error('Invalid type. Use "user" | "role" | "smtp" | "module".')
      }
      process.exit(0)
    } catch (error) {
      this.logger.error(error)
      process.exit(1)
    }
  }
}
