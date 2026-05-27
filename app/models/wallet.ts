import { DateTime } from 'luxon'
import { BaseModel, beforeCreate, column, computed } from '@adonisjs/lucid/orm'

export default class Wallet extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare type: number

  @column()
  declare name: string

  @column()
  declare number: string

  @column()
  declare currency: string

  @column()
  declare balance: number

  @computed()
  get type_bank() {
    return this.type === 0 ? 'cash register' : this.type === 1 ? 'bank' : 'mobile money'
  }

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_models(model: Wallet) {
    model.id = crypto.randomUUID()
  }
}
