import { BaseModel, beforeCreate, column, computed, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import type { T_SUPPLIER_INFO } from '#utils/types'
import SupplyDetail from './supply_detail.js'
import { DateTime } from 'luxon'

export default class SupplyHeader extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare label: string

  @column()
  declare description: string

  @column({ serializeAs: 'supplier_info' })
  declare supplier_info: T_SUPPLIER_INFO

  @column({ serializeAs: 'date_of_issue' })
  declare date_of_issue: Date

  @column()
  declare currency: string

  @column()
  declare status: number

  @computed({ serializeAs: 'status_label' })
  get status_label(): string {
    return this.status === 0 ? 'Draft' : this.status === 1 ? 'Approved' : 'Rejected'
  }

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_value(model: SupplyHeader) {
    model.id = crypto.randomUUID()
  }

  @hasMany(() => SupplyDetail)
  declare details: HasMany<typeof SupplyDetail>

  serializeExtras() {
    return {
      details_count: Number(this.$extras.details_count ?? 0),
    }
  }
}
