import { E_TRANSACTION_STATUS } from '#utils/enums'
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'transactions'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('issuer_id').references('users.id').notNullable()
      table.uuid('beneficiary_id').references('users.id').nullable()
      table.integer('type').notNullable()
      table.float('amount', 4, 2).notNullable()
      table.string('action').notNullable()
      table.integer('item_type').nullable()
      table.uuid('item_id').nullable()
      table.string('comment').nullable()
      table.integer('status').notNullable().defaultTo(E_TRANSACTION_STATUS.PENDING)
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
