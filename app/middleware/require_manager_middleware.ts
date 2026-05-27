import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import api_response from '#utils/api_response'
import Role from '#models/role'

export default class RequireManagerMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const user = ctx.auth.user
    if (!user) return ctx.response.unauthorized()
    const role = await Role.find(user.roleId)
    if (role?.name !== 'manager') {
      return ctx.response.forbidden(api_response().error('Accès réservé aux managers'))
    }
    ctx.params.is_admin = true
    await next()
  }
}
