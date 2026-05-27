/* eslint-disable @typescript-eslint/naming-convention */
import type { HttpContext } from '@adonisjs/core/http'
import UtilsService from '#services/utils.service'
import { role_validator, update_role_validator } from '#validators/config'
import api_response from '#utils/api_response'
import { inject } from '@adonisjs/core'
import Role from '#models/role'
import logger from '@adonisjs/core/services/logger'
import { CONFIG } from '#utils/enums'

@inject()
export default class RolesController {
  constructor(readonly service: UtilsService) {}

  async index({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])

      const query = Role.query()
        .if(q, (search_q) => {
          search_q.whereILike('name', q)
        })
        .preload('_permissions')

      const roles = await query
        .whereNot('name', CONFIG.MANAGER_ROLE)
        .orderBy('created_at', 'desc')
        .paginate(page, limit)

      return response.status(200).json(api_response().success(roles))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(role_validator)
    try {
      const role = await Role.create(payload)
      return response.status(201).json(api_response().success(role, 'Role created successfully'))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update({ request, response }: HttpContext) {
    const role_id = request.param('id')
    const payload = await request.validateUsing(update_role_validator, {
      meta: {
        id: role_id,
      },
    })

    try {
      // -:: 1
      const role_find = await Role.findBy('id', role_id)
      if (!role_find) return response.notFound(api_response().error('No role found.'))
      /**
       * update role
       */
      const role = await role_find.merge(payload).save()
      return response.status(201).json(api_response().success(role))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async destroy({ request, response }: HttpContext) {
    try {
      const role_find = await Role.findBy('id', request.param('id'))
      if (!role_find) return response.notFound(api_response().error('Role not found.'))

      /**
       * delete role
       */

      if (role_find.name === CONFIG.MANAGER_ROLE)
        return response.conflict(api_response().error('Impossible to delete role'))

      await role_find.delete()
      return response.ok(api_response().success(null, 'Role deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
