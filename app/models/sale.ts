/* eslint-disable @typescript-eslint/naming-convention */
import {
  BaseModel,
  beforeCreate,
  beforeSave,
  belongsTo,
  column,
  computed,
  hasMany,
} from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { utils_service } from '#services/utils.service'
import { E_SALE_STATUS } from '#utils/enums'
import SaleDetail from './sale_detail.js'
import { DateTime } from 'luxon'
import User from './user.js'

export default class Sale extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: 'invoice_id' })
  declare invoice_id: string

  @column({ serializeAs: null, columnName: 'seller_id' })
  declare userId: string

  @column({ serializeAs: 'customer_info' })
  declare customer_info: any

  @column({ serializeAs: 'type_seller' })
  declare type_seller: 'user' | 'manager'

  @column({ serializeAs: 'type_sale' })
  declare type_sale: number

  @column()
  declare comment: string

  @column({ serializeAs: 'total_price' })
  declare total_price: number

  @column({ serializeAs: 'total_products' })
  declare total_products: number

  @column()
  declare discount: number

  @column()
  declare balance: number

  @column({
    serializeAs: 'date_of_issue',
  })
  declare date_of_issue: any

  @column()
  declare guarantee: number

  @column()
  declare status: E_SALE_STATUS

  @computed({ serializeAs: 'guarantee_at' })
  get guarantee_at() {
    const format_date = DateTime.fromJSDate(this.date_of_issue)
    return format_date.plus({ days: this.guarantee })
  }

  @computed({ serializeAs: 'amount_paid' })
  get amount_paid() {
    return this.total_price - (this.balance || 0)
  }

  @computed({ serializeAs: 'status_label' })
  get status_label() {
    return E_SALE_STATUS[this.status]
  }

  @column({ serializeAs: 'is_paid' })
  declare is_paid: boolean

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime

  @beforeCreate()
  static async init_value(model: Sale) {
    model.id = crypto.randomUUID()
    model.invoice_id = await utils_service.generate_ref_code(0)
  }

  @beforeSave()
  static async update_status(model: Sale) {
    if (model.is_paid && model.status !== E_SALE_STATUS.CANCELLED) model.status = E_SALE_STATUS.PAID
  }

  @hasMany(() => SaleDetail, {
    onQuery(query) {
      query.preload('product')
    },
  })
  declare details: HasMany<typeof SaleDetail>

  @belongsTo(() => User, {
    onQuery(query) {
      query.select(['id', 'full_name', 'username'])
    },
  })
  declare seller: BelongsTo<typeof User>
}
