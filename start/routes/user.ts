import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const UserProductController = () => import('#controllers/user_products_controller')
const UserController = () => import('#controllers/users_controller')

// Standalone route — no middleware (debug: checking if route registers at all)
router.post('/api/v1/users/resend-invitation/:id', [UserController, 'resend_invitation'])

//
router
  .group(() => {
    router.get('v1/send-mail', [UserController, 'send_email'])
    router
      .group(() => {
        // ── Admin only: user management ────────────────────────────
        router
          .group(() => {
            router.get('', [UserController, 'index'])
            router.put('status/:id', [UserController, 'update_status'])
            router.put('role/:id', [UserController, 'update_role'])
            router.post('', [UserController, 'store'])
            router.get('proposal', [UserController, 'users_proposal'])
          })
          .prefix('users')
          .use(middleware.require_manager())

        // ── All authenticated users: self-service ──────────────────
        router
          .group(() => {
            router.get('me', [UserController, 'me'])
            router.put('change-password', [UserController, 'change_password'])
            router.get('products', [UserProductController, 'index'])
            router.get('products/proposal', [UserProductController, 'products_proposal'])
            router.get('recipients', [UserController, 'recipients'])
            router.get(':id', [UserController, 'show'])
            router.put('', [UserController, 'update'])
          })
          .prefix('user')
      })
      .prefix('v1')
      .use(middleware.auth({ guards: ['api'] }))
  })
  .prefix('api')
