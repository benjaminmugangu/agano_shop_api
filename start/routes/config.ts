import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

//
const RolesController = () => import('#controllers/roles_controller')
const PermissionsController = () => import('#controllers/permissions_controller')
const RolePermissionsController = () => import('#controllers/role_permissions_controller')
const SpecialPermissionsController = () => import('#controllers/special_permissions_controller')
const CategoriesController = () => import('#controllers/categories_controller')
const SubCategoriesController = () => import('#controllers/sub_categories_controller')
const ProductsController = () => import('#controllers/products_controller')

router
  .group(() => {
    router
      .group(() => {
        router.resource('roles', RolesController)
        router.resource('permissions', PermissionsController)
        router.resource('role-permissions', RolePermissionsController).only(['store', 'destroy'])

        router.resource('categories', CategoriesController)
        router.resource('sub-categories', SubCategoriesController)
        router.resource('products', ProductsController)

        router.post('special-permissions/:id', [SpecialPermissionsController, 'store'])
        // router.delete('special-permissions/:id', [SpecialPermissionsController, ''])
      })
      .prefix('v1')
      .use([middleware.auth({ guards: ['api'] }), middleware.require_manager()])
  })
  .prefix('api')
