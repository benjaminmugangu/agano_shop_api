import { BaseModel, beforeCreate, belongsTo, column, computed } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import MainStock from './main_stock.js'
import { DateTime } from 'luxon'

export default class SupplyDetail extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare supplyHeaderId: string

  @column({ serializeAs: null })
  declare mainStockId: string

  @column()
  declare qt: number

  @column()
  declare price: number

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_value(model: SupplyDetail) {
    model.id = crypto.randomUUID()
  }

  @belongsTo(() => MainStock, {
    onQuery(query) {
      query.select('id', 'product_id').preload('product')
    },
    serializeAs: null,
  })
  declare main_stock_product: BelongsTo<typeof MainStock>

  @computed()
  get product() {
    return this.main_stock_product ? this.main_stock_product.product : null
  }
}
