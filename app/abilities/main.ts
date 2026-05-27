/*
|--------------------------------------------------------------------------
| Bouncer abilities
|--------------------------------------------------------------------------
|
| You may export multiple abilities from this file and pre-register them
| when creating the Bouncer instance.
|
| Pre-registered policies and abilities can be referenced as a string by their
| name. Also they are must if want to perform authorization inside Edge
| templates.
|
*/

// import { GROUPED_PERMISSIONS, ROLE_PERMISSION_OUTPUT } from '#utils/types'
// import { APP_MODULE, PERMISSION_ACTIONS } from '#utils/enums'
import { Bouncer } from '@adonisjs/bouncer'
// import Role from '#models/role'

/**
 * Delete the following ability to start from
 * scratch
 */
export const editUser = Bouncer.ability(() => {
  return true
})

// export const manager_user = Bouncer.ability(
//   (role: Role, module: APP_MODULE, required_actions: PERMISSION_ACTIONS[]) => {
//     const permissions: GROUPED_PERMISSIONS = role.permissions ?? {}
//     const module_actions = extract_module_actions(permissions, module)

//     const has_some_permission = required_actions.some(
//       (action) =>
//         module_actions.includes(`${module}_${action}`) || module_actions.includes(`${module}_*`)
//     )

//     return has_some_permission
//   }
// )

// const extract_module_actions = (
//   permissions: GROUPED_PERMISSIONS,
//   _module: APP_MODULE
// ): string[] => {
//   const perms = permissions[_module] || []
//   return perms.map((perm: ROLE_PERMISSION_OUTPUT) => `${_module}_${perm.action}`)
// }
