import Role from '#models/role'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import logger from '@adonisjs/core/services/logger'

export default class IsAdminMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    try {
      // ctx.auth.user is set by the auth middleware that runs before this one
      const user = ctx.auth.user
      const authHeader = ctx.request.header('authorization')
      logger.info(`[is_admin] method=${ctx.request.method()} url=${ctx.request.url()} user=${user?.id ?? 'NULL'} auth_header=${authHeader ? 'present' : 'MISSING'}`)
      if (!user) return ctx.response.unauthorized()
      const role = await Role.find(user.roleId)

      ctx.params.is_admin = role?.name === 'manager'
      await next()
    } catch (error) {
      logger.error(error)
      return ctx.response.unauthorized()
    }
  }
}
