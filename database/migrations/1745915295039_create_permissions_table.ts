import { BaseSchema } from '@adonisjs/lucid/schema'
import { PERMISSION_ACTIONS } from '#utils/enums'

export default class extends BaseSchema {
  protected tableName = 'permissions'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary()
      table.string('module').notNullable()
      table.enum('action', Object.values(PERMISSION_ACTIONS)).notNullable()
      table.unique(['module', 'action'])
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
