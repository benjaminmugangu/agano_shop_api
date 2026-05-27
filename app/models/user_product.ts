import { BaseModel, beforeCreate, belongsTo, column, computed } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Product from './product.js'
import { DateTime } from 'luxon'

export default class UserProduct extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare userId: string

  @column({ serializeAs: null })
  declare productId: string

  @column()
  declare qt: number

  @column()
  declare status: boolean

  @computed({ serializeAs: 'min_price' })
  get min_price() {
    return this.product.min_price || 0
  }

  @computed({ serializeAs: 'max_price' })
  get max_price() {
    return this.product.max_price || 0
  }

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_models(userProduct: UserProduct) {
    userProduct.id = crypto.randomUUID()
  }

  @belongsTo(() => Product, {
    onQuery(query) {
      query.preload('sub_category', (sub) => {
        sub.select('id', 'designation')
      })
    },
  })
  declare product: BelongsTo<typeof Product>
}
