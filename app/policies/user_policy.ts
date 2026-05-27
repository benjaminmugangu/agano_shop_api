// /* eslint-disable @typescript-eslint/naming-convention */
// import { GROUPED_PERMISSIONS, ROLE_PERMISSION_OUTPUT } from '#utils/types'
// import { APP_MODULE, PERMISSION_ACTIONS } from '#utils/enums'
// import { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { BasePolicy } from '@adonisjs/bouncer'
// import Role from '#models/role'

export default class UserPolicy extends BasePolicy {
  // create(
  //   role: Role,
  //   module: APP_MODULE,
  //   required_actions: PERMISSION_ACTIONS[]
  // ): AuthorizerResponse {
  //   // const permissions: GROUPED_PERMISSIONS = role.permissions ?? {}
  //   // const module_actions = this.extract_module_actions(permissions, module)
  //   // const has_some_permission = required_actions.some(
  //   //   (action) =>
  //   //     module_actions.includes(`${module}_${action}`) || module_actions.includes(`${module}_*`)
  //   // )
  //   // return has_some_permission
  // }
  /**
   * Only the post creator can edit the post
   */
  // edit(user: User, post: Post): AuthorizerResponse {
  //   return user.id === post.userId
  // }
  // /**
  //  * Only the post creator can delete the post
  //  */
  // delete(user: User, post: Post): AuthorizerResponse {
  //   return user.id === post.userId
  // }
  // extract_module_actions = (permissions: GROUPED_PERMISSIONS, _module: APP_MODULE): string[] => {
  //   const perms = permissions[_module] || []
  //   return perms.map((perm: ROLE_PERMISSION_OUTPUT) => `${_module}_${perm.action}`)
  // }
}
