import { afterCreate, BaseModel, beforeCreate, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import RobotSystemEvent from '#events/robot_system'
import SubCategory from './sub_category.js'
import MainStock from './main_stock.js'
import { DateTime } from 'luxon'

export default class Product extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare designation: string

  @column()
  declare description: string

  @column({ serializeAs: null })
  declare subCategoryId: string

  @column({
    consume(value) {
      return JSON.parse(value)
    },
    prepare(value) {
      return JSON.stringify(value)
    },
  })
  declare characteristics: Array<Record<string, unknown>>

  @column({ serializeAs: 'min_price' })
  declare min_price: number

  @column({ serializeAs: 'max_price' })
  declare max_price: number

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_id(product: Product) {
    product.id = crypto.randomUUID()
  }

  @afterCreate()
  static create_stock(product: Product) {
    RobotSystemEvent.dispatch({
      callback: () => {
        MainStock.create({
          productId: product.id,
          qt: 0,
        })
      },
    })
  }

  @belongsTo(() => SubCategory)
  declare sub_category: BelongsTo<typeof SubCategory>
}
