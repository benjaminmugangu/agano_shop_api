import { BaseModel, beforeCreate, belongsTo, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import Product from './product.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class UserSupplyDetail extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare userSupplyHeaderId: string

  @column({ serializeAs: null })
  declare productId: string

  @column()
  declare qt: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_models(model: UserSupplyDetail) {
    model.id = crypto.randomUUID()
  }

  @belongsTo(() => Product, {
    onQuery(query) {
      query.select(['id', 'designation', 'description'])
    },
  })
  declare product: BelongsTo<typeof Product>
}
