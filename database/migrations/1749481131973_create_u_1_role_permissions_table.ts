import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'role_permissions'

  async up() {
    this.schema.alterTable(this.tableName, () => {
      // table.dropUnique(['role_id', 'permission_id'])
      // table.uuid('permission_id').references('permissions.id').onDelete('cascade').alter()
      // table.
      // table.uuid('role_id').references('roles.id').onDelete('cascade').alter()
      // table.unique(['role_id', 'permission_id'])
    })
  }

  async down() {}
}
