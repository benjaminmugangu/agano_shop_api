import { BaseModel, beforeCreate, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Product from './product.js'
import { DateTime } from 'luxon'

export default class SaleDetail extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare saleId: string

  @column({ serializeAs: null })
  declare productId: string

  @column()
  declare qt: number

  @column()
  declare price: number

  @column()
  declare discount: number

  @column({ serializeAs: 'total_price' })
  declare totalPrice: number

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static async init_value(model: SaleDetail) {
    model.id = crypto.randomUUID()
  }

  @belongsTo(() => Product, {
    onQuery(query) {
      query.select(['id', 'designation', 'description'])
    },
  })
  declare product: BelongsTo<typeof Product>
}
