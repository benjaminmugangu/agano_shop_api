import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const SupplyHeaderController = () => import('#controllers/supply_headers_controller')
const MainStockController = () => import('#controllers/main_stocks_controller')
const InventoryController = () => import('#controllers/inventory_controller')
const ManagerController = () => import('#controllers/manager_controller')

router
  .group(() => {
    router
      .group(() => {
        router.get('main-stocks', [MainStockController, 'index'])
        router.get('main-stock/products-proposal', [MainStockController, 'products_proposal'])
        router.get('main-stock/:id', [MainStockController, 'show'])

        router
          .group(() => {
            router.get('main-stocks', [SupplyHeaderController, 'index'])
            router.post('main-stocks', [SupplyHeaderController, 'store'])
            router.get('main-stock/:id', [SupplyHeaderController, 'show'])
            router.delete('main-stock/:id', [SupplyHeaderController, 'destroy'])
            router.put('main-stock/:id', [SupplyHeaderController, 'update'])
          })
          .prefix('supply')

        // ── Inventory (enriched stock) — manager only ──────────────
        router
          .group(() => {
            router.get('', [InventoryController, 'index'])
            router.get(':id', [InventoryController, 'show'])
          })
          .prefix('inventory')
          .use(middleware.require_manager())

        // ── Manager overview — manager only ────────────────────────
        router
          .group(() => {
            router.get('users-stats', [ManagerController, 'users_stats'])
            router.get('user/:id/activities', [ManagerController, 'user_activities'])
          })
          .prefix('manager')
          .use(middleware.require_manager())
      })
      .prefix('v1')
      .use([middleware.auth({ guards: ['api'] }), middleware.require_manager()])
  })
  .prefix('api')
