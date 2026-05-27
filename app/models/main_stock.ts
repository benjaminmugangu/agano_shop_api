import { BaseModel, beforeCreate, belongsTo, column, computed } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Product from './product.js'
import { DateTime } from 'luxon'

export default class MainStock extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare productId: string

  @column()
  declare qt: number

  @column()
  declare status: boolean

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  // @computed()
  // get product() {
  //   return this._product ? this._product.designation : null
  // }

  @computed({ serializeAs: 'min_price' })
  get min_price() {
    return this.product.min_price || 0
  }

  @computed({ serializeAs: 'max_price' })
  get max_price() {
    return this.product.max_price || 0
  }

  @beforeCreate()
  static init_value(model: MainStock) {
    model.id = crypto.randomUUID()
  }

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>
}
