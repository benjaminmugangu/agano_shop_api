import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'sales'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.string('invoice_id').unique()
      table.uuid('seller_id').references('users.id').notNullable()
      table.enum('type_seller', ['user', 'manager']).notNullable()
      table
        .json('customer_info')
        .defaultTo({
          name: '',
          phone_number: '',
          address: '',
        })
        .nullable()
      table.enum('type_sale', [0, 1]).notNullable()
      table.integer('guarantee').defaultTo(7)
      table.string('comment').nullable()
      table.float('total_price', 4, 2).notNullable().defaultTo(0)
      table.float('total_qt', 4, 2).notNullable().defaultTo(0)
      table.float('discount', 4, 2).notNullable().defaultTo(0)
      table.float('balance', 4, 2).notNullable().defaultTo(0)
      table.boolean('is_paid').defaultTo(false)
      table.timestamp('date_of_issue').notNullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
