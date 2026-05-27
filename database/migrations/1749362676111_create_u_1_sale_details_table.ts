import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'sale_details'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('total_price')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.float('total_price', 4, 2).notNullable()
    })
  }
}
