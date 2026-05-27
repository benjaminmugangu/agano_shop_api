/* eslint-disable @typescript-eslint/naming-convention */
import { delete_role_permission_validator, role_permission_validator } from '#validators/config'
import type { HttpContext } from '@adonisjs/core/http'
import RolePermission from '#models/role_permission'
import UtilsService from '#services/utils.service'
import { ROLE_PERMISSION } from '#utils/types'
import api_response from '#utils/api_response'
import { inject } from '@adonisjs/core'

@inject()
export default class RolePermissionsController {
  constructor(readonly service: UtilsService) {}

  async store({ request, response }: HttpContext) {
    const { role_id, permissions } = await request.validateUsing(role_permission_validator)
    try {
      // format new permissions
      //1
      const formatted_permissions = this.service.filtered_permissions(permissions)
      const permissions_ids = await this.service.get_permissions_ids(formatted_permissions)

      // delete old permissions
      const get_ids = permissions_ids.map((permission) => permission.id)
      await RolePermission.query()
        .where('role_id', role_id)
        .whereNotIn('permission_id', get_ids)
        .delete()

      //
      const inputs: ROLE_PERMISSION[] = []
      get_ids.map((id) => {
        inputs.push({
          roleId: role_id,
          permissionId: id,
        })
      })

      const role_permissions = await RolePermission.updateOrCreateMany(
        ['roleId', 'permissionId'],
        inputs
      )
      return response
        .status(201)
        .json(api_response().success({ role_permissions }, 'Role permissions created successfully'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async destroy({ request, response }: HttpContext) {
    const { permissions } = await request.validateUsing(delete_role_permission_validator)
    try {
      const role_permission_find = await RolePermission.query()
        .whereIn('permission_id', permissions)
        .select('id')
        .exec()

      if (!role_permission_find.length)
        return response.notFound(api_response().error('Role permission not found.'))

      await RolePermission.query().whereIn('permission_id', permissions).delete()
      return response.ok(api_response().success(null, 'Role permission deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
