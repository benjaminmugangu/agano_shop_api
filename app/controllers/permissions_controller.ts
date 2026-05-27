/* eslint-disable @typescript-eslint/naming-convention */
import { permission_validator } from '#validators/config'
import type { HttpContext } from '@adonisjs/core/http'
import api_response from '#utils/api_response'
import Permission from '#models/permission'
import { PERMISSION_ACTIONS } from '#utils/enums'

export default class PermissionsController {
  //
  async index({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])
      const query = Permission.query().if(q, (search_q) => {
        search_q.whereILike('module', q)
      })

      const permissions = await query.orderBy('created_at', 'desc').paginate(page, limit)
      return response.status(200).json(api_response().success(permissions))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async show({ request, response }: HttpContext) {
    try {
      const permission_find = await Permission.findBy('id', request.param('id'))
      if (!permission_find) return response.notFound(api_response().error('Permission not found.'))

      return response.ok(api_response().success(permission_find))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(permission_validator)
    try {
      const inputs = Object.values(PERMISSION_ACTIONS).map((permission) => {
        return {
          module: payload.module,
          action: permission,
        }
      })

      const permission = await Permission.updateOrCreateMany(['module', 'action'], inputs)
      return response
        .status(201)
        .json(api_response().success(permission, 'Permission created successfully'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async destroy({ request, response }: HttpContext) {
    try {
      const permission_find = await Permission.findBy('id', request.param('id'))
      if (!permission_find) return response.notFound(api_response().error('Permission not found.'))

      await permission_find.delete()
      return response.ok(api_response().success(null, 'Permission deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
