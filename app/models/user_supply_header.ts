import { BaseModel, beforeCreate, belongsTo, column, computed, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import UserSupplyDetail from '#models/user_supply_detail'
import { DateTime } from 'luxon'
import User from '#models/user'

export default class UserSupplyHeader extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare providerId: string

  @column({ serializeAs: null })
  declare customerId: string

  @column()
  declare label: string

  @column()
  declare description: string

  @column({ serializeAs: 'supplier_info' })
  declare supplier_info: object

  @column({ serializeAs: 'date_of_issue' })
  declare date_of_issue: Date

  @column({ serializeAs: 'provider_origin' })
  declare provider_origin: 'manager' | 'user'

  @column()
  declare status: number

  @computed()
  get status_label() {
    return this.status === 1 ? 'Approved' : this.status === -1 ? 'Rejected' : 'Pending'
  }

  @column({
    prepare(value: Record<string, unknown>[]) {
      // verify if is array
      return JSON.stringify(Array.isArray(value) ? value : [])
    },
    consume(value: string) {
      return JSON.parse(value)
    },
  })
  declare comment: Record<string, unknown>[]

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_models(model: UserSupplyHeader) {
    model.id = crypto.randomUUID()
  }

  @belongsTo(() => User, {
    foreignKey: 'providerId',
    onQuery(query) {
      query.select('id', 'full_name', 'phone_number')
    },
  })
  declare provider: BelongsTo<typeof User>

  @belongsTo(() => User, {
    foreignKey: 'customerId',
    onQuery(query) {
      query.select('id', 'full_name', 'phone_number')
    },
  })
  declare customer: BelongsTo<typeof User>

  @hasMany(() => UserSupplyDetail, {
    onQuery(query) {
      query.preload('product')
    },
  })
  declare details: HasMany<typeof UserSupplyDetail>

  serializeExtras() {
    const count = Number(this.$extras.details_count ?? 0)
    return {
      item_count: count,
      details_count: count,
    }
  }
}
