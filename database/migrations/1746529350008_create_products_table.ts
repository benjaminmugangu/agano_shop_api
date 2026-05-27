import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'products'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.string('designation').notNullable()
      table.string('description').nullable()
      table.uuid('sub_category_id').references('sub_categories.id').nullable()
      table.text('characteristics')
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.unique(['designation', 'sub_category_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
