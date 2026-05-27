/* eslint-disable @typescript-eslint/naming-convention */
import { E_TRANSACTION_ACTION, E_TRANSACTION_STATUS, E_TRANSACTION_TYPE } from '#utils/enums'
import { BaseModel, beforeCreate, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import UserWallet from './user_wallet.js'
import Wallet from './wallet.js'
import { DateTime } from 'luxon'
import User from './user.js'

export default class Transaction extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ columnName: 'issuer_id' })
  declare issuer_id: string

  @column()
  declare beneficiary_id: string

  @column()
  declare type: E_TRANSACTION_TYPE

  @column()
  declare action: E_TRANSACTION_ACTION

  @column()
  declare amount: number

  @column()
  declare item_type: number

  @column()
  declare item_id: string

  @column()
  declare of: 'user' | 'manager'

  @column()
  declare comment: string

  @column()
  declare status: E_TRANSACTION_STATUS

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @beforeCreate()
  static init_val(transaction: Transaction) {
    transaction.id = crypto.randomUUID()
  }

  @belongsTo(() => User, {
    foreignKey: 'issuer_id',
  })
  declare issuer: BelongsTo<typeof User>

  @belongsTo(() => User, {
    foreignKey: 'beneficiary_id',
  })
  declare beneficiary: BelongsTo<typeof User>

  // init wallet
  static async init_user_wallet(transaction: Transaction) {
    // find user wallet
    const user_wallet = await User.query()
      .where('id', transaction.issuer_id)
      .preload('role')
      .first()

    const is_manager = user_wallet?.role?.name === 'manager'
    const model = is_manager ? Wallet : UserWallet

    const query = model
      .query()
      .if(!is_manager, (_query) => _query.where('user_id', transaction.issuer_id))

    transaction.type === E_TRANSACTION_TYPE.INPUT
      ? query.increment('balance', transaction.amount)
      : query.decrement('balance', transaction.amount)

    await query.first()
  }

  //
  serializeExtras = true
}
