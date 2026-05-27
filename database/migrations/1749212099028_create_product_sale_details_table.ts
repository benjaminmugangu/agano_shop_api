import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'sale_details'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('sale_id').references('id').inTable('sales').notNullable().onDelete('cascade')
      table.uuid('product_id').references('id').inTable('products').notNullable()
      table.integer('qt').defaultTo(1)
      table.float('price', 4, 4).notNullable()
      table.float('discount', 4, 4).defaultTo(0)
      table.float('total_price', 4, 4).notNullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
