import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'supply_headers'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.string('label').notNullable()
      table.string('description').nullable()
      table.jsonb('supplier_info').defaultTo({
        name: '-',
        phone_number: '-',
        email: '-',
        address: '-',
      })
      table.date('date_of_issue').notNullable()
      table.string('currency').defaultTo('USD')
      table.integer('status').defaultTo(0)
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
