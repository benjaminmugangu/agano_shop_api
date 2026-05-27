import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'user_supply_headers'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('customer_id').references('id').inTable('users').notNullable()
      table.uuid('provider_id').references('id').inTable('users').nullable()
      table.string('label').notNullable()
      table.string('description').nullable()
      table.jsonb('supplier_info').defaultTo({})
      table.date('date_of_issue').notNullable()
      table.enum('provider_origin', ['manager', 'user']).defaultTo('manager')
      table.integer('status').defaultTo(0)
      table.text('comment').nullable().defaultTo(JSON.stringify([]))
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
