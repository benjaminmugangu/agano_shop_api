/* eslint-disable @typescript-eslint/naming-convention */
import SpecialPermission from '#models/special_permission'
import { PERMISSION_ACTIONS } from '#utils/enums'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import RolePermission from '#models/role_permission'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import Permission from '#models/permission'
import Role from '#models/role'

// ─── All modules with their routes ───────────────────────────────────────────
const MODULES = [
  { module: 'Dashboard',                path: '/dashboard' },
  { module: 'Caisse',                   path: '/cashbox' },
  { module: 'Ventes',                   path: '/sell' },
  { module: 'Produits principals',      path: '/product/principal_prod' },
  { module: 'Produits',                 path: '/product/productDetail' },
  { module: 'Transfert de stock',       path: '/product/transfert' },
  { module: 'Demandes de fournitures',  path: '/product/supply' },
  { module: 'Gestion des stocks',       path: '/product/cart' },
  { module: 'Utilisateurs',             path: '/users' },
  { module: 'Configuration',            path: '' },
  { module: 'Inventaire',               path: '/product/inventory' },
  { module: 'Espace Manager',           path: '/manager' },
]

// ─── Permission matrix per role ──────────────────────────────────────────────
const ROLE_PERMISSION_MATRIX: Record<string, string[]> = {
  // Manager: everything
  manager: MODULES.map((m) => m.module),

  // Seller: sales workflow + their own stock requests
  seller: [
    'Dashboard',
    'Ventes',
    'Gestion des stocks',
    'Demandes de fournitures',
  ],

  // Cashier: cash register + read sales
  cashier: [
    'Dashboard',
    'Caisse',
    'Ventes',
  ],

  // Viewer: read-only dashboard + stock overview
  viewer: [
    'Dashboard',
    'Produits',
    'Gestion des stocks',
  ],
}

export default class extends BaseSeeder {
  async run() {
    // Build all permission rows
    const inputs = MODULES.flatMap((item) =>
      Object.values(PERMISSION_ACTIONS).map((action) => ({
        module: item.module,
        path: item.path,
        action,
      }))
    )

    // Clear existing permission data (idempotent reset)
    await Promise.all([
      SpecialPermission.query().delete(),
      RolePermission.query().delete(),
      Permission.query().delete(),
    ])

    const trx = await db.transaction()

    try {
      // Create all permissions
      const permissions = await Permission.createMany(inputs, { client: trx })

      // Ensure all roles exist and assign permissions
      for (const [roleName, allowedModules] of Object.entries(ROLE_PERMISSION_MATRIX)) {
        const role = await Role.firstOrCreate(
          { name: roleName },
          { name: roleName, description: `Rôle ${roleName}`, status: true },
          { client: trx }
        )
        role.useTransaction(trx)

        const permissionIds = permissions
          .filter((p) => allowedModules.includes(p.module))
          .map((p) => ({
            permissionId: p.id,
            roleId: role.id,
          }))

        if (permissionIds.length > 0) {
          await RolePermission.createMany(permissionIds, { client: trx })
        }

        logger.info(`[Seed] Role "${roleName}" → ${permissionIds.length} permissions assigned`)
      }

      await trx.commit()
      logger.info('[Seed] module_config_seeder: done')
    } catch (error) {
      logger.error(error)
      await trx.rollback()
    }
  }
}
