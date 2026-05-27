import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const TransactionController = () => import('#controllers/transactions_controller')
//
router
  .group(() => {
    router
      .group(() => {
        router
          .group(() => {
            router.get('', [TransactionController, 'index'])
            router.post('', [TransactionController, 'store'])
          })
          .prefix('transactions')
      })
      .prefix('v1')
      .use([middleware.auth({ guards: ['api'] }), middleware.require_manager()])
  })
  .prefix('api')
