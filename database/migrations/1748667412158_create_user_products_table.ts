import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'user_products'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('user_id').references('id').inTable('users')
      table.uuid('product_id').references('id').inTable('products')
      table.integer('qt').defaultTo(0)
      table.boolean('status').defaultTo(true)
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.unique(['user_id', 'product_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
