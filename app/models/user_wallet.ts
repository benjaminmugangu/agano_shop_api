import { DateTime } from 'luxon'
import { BaseModel, beforeCreate, column, computed } from '@adonisjs/lucid/orm'

export default class UserWallet extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: null })
  declare userId: string

  @column()
  declare name: string

  @column({ serializeAs: null })
  declare type: number

  @computed()
  get type_bank() {
    return this.type === 0 ? 'cash register' : this.type === 1 ? 'bank' : 'mobile money'
  }

  @column()
  declare number: string

  @column()
  declare currency: string

  @column()
  declare balance: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_models(model: UserWallet) {
    model.id = crypto.randomUUID()
  }
}
