import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'user_wallets'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('user_id').references('users.id').nullable().onDelete('cascade').unique()
      table.integer('type').notNullable().defaultTo(0)
      table.string('name')
      table.string('number').unique()
      table.string('currency').nullable().defaultTo('USD')
      table.float('balance', 4, 4).notNullable().defaultTo(0)
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
