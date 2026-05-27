import { BaseModel, beforeCreate, column, manyToMany, computed } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import { GROUPED_ROLE_PERMISSIONS } from '#utils/types'
import Permission from './permission.js'
import { DateTime } from 'luxon'

export default class Role extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare name: string

  @column()
  declare description: string

  @column()
  declare status: boolean

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static generateId(role: Role) {
    role.id = crypto.randomUUID()
  }

  @manyToMany(() => Permission, {
    pivotTable: 'role_permissions',
    relatedKey: 'id',
    serializeAs: null,
  })
  declare _permissions: ManyToMany<typeof Permission>

  @computed()
  get permissions() {
    return this._permissions ? this.groupe_permission(this._permissions) : undefined
  }

  //
  groupe_permission = (permissions: Permission[]) => {
    const grouped = permissions.reduce((acc, permission) => {
      const existing = acc.find((item) => item.module === permission.module)

      if (existing) {
        // Évite les doublons d'action
        if (!existing.actions.includes(permission.action)) {
          existing.actions.push(permission.action)
        }
      } else {
        acc.push({
          module: permission.module,
          path: permission.path || '?',
          actions: [permission.action],
        })
      }

      return acc
    }, [] as GROUPED_ROLE_PERMISSIONS[])

    return grouped
  }
}
