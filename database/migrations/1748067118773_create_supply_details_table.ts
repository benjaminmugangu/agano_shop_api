import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'supply_details'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('supply_header_id').references('supply_headers.id').notNullable()
      table.uuid('main_stock_id').references('main_stocks.id').notNullable()
      table.integer('qt').notNullable().defaultTo(1)
      table.float('price', 4, 2).notNullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.unique(['main_stock_id', 'supply_header_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
