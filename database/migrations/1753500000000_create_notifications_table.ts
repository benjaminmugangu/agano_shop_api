import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  protected tableName = 'notifications'
  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('user_id').references('users.id').notNullable()
      table.string('type').notNullable()          // 'supply', 'transfer', 'sale', 'status', 'expense'
      table.string('title').notNullable()
      table.text('message').notNullable()
      table.uuid('reference_id').nullable()       // ID of related record (optional)
      table.boolean('is_read').defaultTo(false)
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }
  async down() { this.schema.dropTable(this.tableName) }
}
