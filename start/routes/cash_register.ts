import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const CashRegistersController = () => import('#controllers/cash_registers_controller')

//
router
  .group(() => {
    router
      .group(() => {
        router.get('balance', [CashRegistersController, 'get_balance'])
      })
      .prefix('v1')
      .use([middleware.auth({ guards: ['api'] }), middleware.require_manager()])
    router
      .group(() => {
        router.post('cash-register/expense', [CashRegistersController, 'create_expense'])
      })
      .prefix('v1')
      .use(middleware.auth({ guards: ['api'] }))
  })
  .prefix('api')
