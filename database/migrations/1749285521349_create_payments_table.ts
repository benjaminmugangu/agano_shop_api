import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'payments'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('seller_id').references('users.id').notNullable()
      table.float('balance_before', 4, 2).notNullable()
      table.float('amount', 4, 2).notNullable()
      table.float('balance_after', 4, 2).notNullable()
      table.string('comment').nullable()
      table.jsonb('transaction_info').defaultTo({})
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
