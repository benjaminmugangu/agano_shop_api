import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'user_supply_headers'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.setNullable('customer_id')
    })
  }

  async down() {}
}
