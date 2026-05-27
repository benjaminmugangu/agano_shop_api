import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const AuthController = () => import('#controllers/auth_controller')
//
router
  .group(() => {
    router
      .group(() => {
        router.post('login', [AuthController, 'store'])
        router.post('forget-password', [AuthController, 'forget'])

        router
          .group(() => {
            router.post('logout', [AuthController, 'destroy'])
            router.put('reset-password', [AuthController, 'reset'])
          })
          .use(
            middleware.auth({
              guards: ['api'],
            })
          )
      })
      .prefix('v1/auth')
  })
  .prefix('api')
