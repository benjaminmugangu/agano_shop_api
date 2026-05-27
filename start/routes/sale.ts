import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const SaleController = () => import('#controllers/sales_controller')

//
router
  .group(() => {
    router
      .group(() => {
        router
          .group(() => {
            router.get('', [SaleController, 'index'])
            router.get(':id', [SaleController, 'show'])
            router.post('', [SaleController, 'store'])
          })
          .prefix('sales')

        router
          .group(() => {
            router.get('products-proposal', [SaleController, 'products_proposal'])
            router.post('pay', [SaleController, 'pay'])
            router.delete('cancel/:id', [SaleController, 'destroy'])
          })
          .prefix('sale')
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
