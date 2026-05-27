import { BaseCommand, flags } from '@adonisjs/core/ace'
import Role from '#models/role'
import User from '#models/user'

export default class CreateUser extends BaseCommand {
  static commandName = 'create:user'
  static description = 'Create a user with a given role and password (non-interactive)'

  static options = {
    startApp: true,
  }

  @flags.string({
    alias: 'n',
    description: 'Full name',
  })
  declare fullName: string

  @flags.string({
    alias: 'e',
    description: 'Email',
  })
  declare email: string

  @flags.string({
    alias: 'r',
    description: 'Role name',
    default: 'manager',
  })
  declare role: string

  @flags.string({
    alias: 'p',
    description: 'Plain password to set (will be hashed)',
    default: 'Admin@123456',
  })
  declare password: string

  async run() {
    if (!this.fullName || !this.email) {
      this.logger.error(
        'Missing required flags. Example: node ace create:user -n "Admin" -e "admin@local.test"'
      )
      return
    }

    const roleName = this.role.toLowerCase().trim()
    const role = await Role.firstOrCreate(
      { name: roleName },
      { name: roleName, description: roleName === 'manager' ? 'Manager of system' : undefined }
    )

    let user = await User.findBy('email', this.email)

    if (!user) {
      user = await User.create({
        full_name: this.fullName,
        email: this.email,
        roleId: role.id,
        status: true,
      })
    }

    // Ensure the user has the requested role + password (useful if user already existed)
    user.roleId = role.id
    user.status = true
    user.password = this.password
    await user.save()

    await user.load('role')

    this.logger.success('User ready')
    this.logger.info(`email: ${user.email}`)
    this.logger.info(`password: ${this.password}`)
    this.logger.info(`role: ${user.role.name}`)
  }
}
