import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const DashboardController = () => import('#controllers/dashboard_controller')

router
  .group(() => {
    router
      .group(() => {
        router.get('dashboard', [DashboardController, 'index'])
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
