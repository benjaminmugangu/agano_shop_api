import { BaseModel, beforeCreate, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class Incrementor extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare type: number

  @column()
  declare value: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_value(model: Incrementor) {
    model.id = crypto.randomUUID()
  }
}
