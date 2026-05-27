import { BaseModel, beforeCreate, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Category from './category.js'
import { DateTime } from 'luxon'

export default class SubCategory extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare categoryId: string

  @column()
  declare designation: string

  @column()
  declare description: string

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_id(sub_category: SubCategory) {
    sub_category.id = crypto.randomUUID()
  }

  @belongsTo(() => Category, {})
  declare category: BelongsTo<typeof Category>
}
