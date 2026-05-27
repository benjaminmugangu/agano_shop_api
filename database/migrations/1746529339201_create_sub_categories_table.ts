import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'sub_categories'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.uuid('category_id').references('categories.id').notNullable()
      table.string('designation').notNullable()
      table.string('description').nullable()
      table.boolean('status').defaultTo(true)
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.unique(['category_id', 'designation'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
