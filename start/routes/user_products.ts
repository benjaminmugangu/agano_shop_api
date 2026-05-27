// import { UserProduct } from '#models/user_product';
import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

// const UserProduct = () => import('#controllers/user_products_controller')
const SupplyUserProduct = () => import('#controllers/user_supplies_controller')
//
router
  .group(() => {
    router
      .group(() => {
        router
          .group(() => {
            router.get('users', [SupplyUserProduct, 'index'])
            router.post('users', [SupplyUserProduct, 'store'])
            router.get('user/:id', [SupplyUserProduct, 'show'])
          })
          .prefix('supply')

        router.put('supplied/user/:id', [SupplyUserProduct, 'update'])
      })
      .prefix('v1')
      .use([
        middleware.auth({
          guards: ['api'],
        }),
        middleware.is_admin(),
      ])
  })
  .prefix('api')
