/* eslint-disable @typescript-eslint/naming-convention */
import { special_permission_validator } from '#validators/config'
import SpecialPermission from '#models/special_permission'
import type { HttpContext } from '@adonisjs/core/http'
import RolePermission from '#models/role_permission'
import UtilsService from '#services/utils.service'
import { SPECIAL_PERMISSION } from '#utils/types'
import api_response from '#utils/api_response'
import { inject } from '@adonisjs/core'
import User from '#models/user'

export default class SpecialPermissionsController {
  @inject()
  async store({ request, response }: HttpContext, service: UtilsService) {
    const { permissions } = await request.validateUsing(special_permission_validator)
    try {
      //1
      const inputs: SPECIAL_PERMISSION[] = []
      const user_id = request.param('id')

      //find user
      const user = await User.findBy('id', user_id)
      if (!user) return response.notFound(api_response().error('User not found.'))

      //2 get user special permissions & role permissions
      const permission_ids = await service.get_permissions_ids(permissions)
      const [_special_permissions, role_permissions] = await Promise.all([
        SpecialPermission.query().where('user_id', user.id).select('permission_id').exec(),
        RolePermission.query().where('role_id', user.roleId).exec(),
      ])

      // permissions to delete
      const format_sp_permissions = new Set(permission_ids.map((pid) => pid.id))
      const permission_to_delete = _special_permissions.filter(
        (pid) => !format_sp_permissions.has(pid.permissionId)
      )

      // permissions to add
      const existingPermissionIds = new Set(role_permissions.map((rp) => rp.permissionId))
      const permission_to_add = permission_ids.filter((pid) => !existingPermissionIds.has(pid.id))

      //4
      permission_to_add.map((pid) => {
        inputs.push({
          userId: user.id,
          permissionId: pid.id,
        })
      })
      //

      const [special_permissions] = await Promise.all([
        SpecialPermission.updateOrCreateMany(['userId', 'permissionId'], inputs),
      ])
      return response.ok(
        api_response().success(
          { permission_to_delete, special_permissions },
          'Special permissions created successfully'
        )
      )
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
