import { DateTime } from 'luxon'
import { BaseModel, beforeCreate, column, computed } from '@adonisjs/lucid/orm'
import { PERMISSION_ACTIONS } from '#utils/enums'

export default class Permission extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare module: string

  @column()
  declare path: string

  @column()
  declare action: PERMISSION_ACTIONS

  @computed()
  get label() {
    return `${this.module}_${this.action}`
  }

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static generate_id(permission: Permission) {
    permission.id = crypto.randomUUID()
  }
}
