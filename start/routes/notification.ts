import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const NotificationsController = () => import('#controllers/notifications_controller')

router.group(() => {
  router.group(() => {
    router.get('notifications', [NotificationsController, 'index'])
    router.put('notifications/read-all', [NotificationsController, 'markAllRead'])
    router.put('notifications/:id', [NotificationsController, 'markRead'])
  })
  .prefix('v1')
  .use(middleware.auth({ guards: ['api'] }))
}).prefix('api')
