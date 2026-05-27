/* eslint-disable @typescript-eslint/naming-convention */
import { PERMISSION_ACTIONS } from '#utils/enums'
import vine from '@vinejs/vine'

//  ROLE
export const role_validator = vine.compile(
  vine.object({
    name: vine
      .string()
      .minLength(3)
      .maxLength(50)
      .exists(async (db, value) => {
        const find = await db.from('roles').where('name', value).first()
        return !find
      }),
    description: vine.string().optional(),
  })
)

export const update_role_validator = vine.withMetaData<{ id: string }>().compile(
  vine.object({
    name: vine
      .string()
      .unique(async (db, value, field) => {
        const find = await db
          .from('roles')
          .whereNot('id', field.meta.id)
          .where('name', value)
          .first()
        return !find
      })
      .optional()
      .requiredIfMissing(['description']),
    description: vine.string().optional(),
  })
)

export const role_exist_validator = vine.compile(
  vine.object({
    id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db.from('roles').where('id', value).first()
        return !find
      }),
  })
)

/* ------------------------------- Permission ------------------------------- */

export const permission_validator = vine.compile(
  vine.object({
    module: vine.string().minLength(3).maxLength(25),
    path: vine.string().maxLength(200),
  })
)

export const role_permission_validator = vine.compile(
  vine.object({
    role_id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db.from('roles').where('id', value).first()
        return find
      }),
    permissions: vine
      .array(
        vine.object({
          module: vine.string().minLength(3).maxLength(25),
          actions: vine.array(vine.enum(Object.values(PERMISSION_ACTIONS))).minLength(1),
        })
      )
      .minLength(1),
  })
)
export const delete_role_permission_validator = vine.compile(
  vine.object({
    permissions: vine.array(
      vine
        .string()
        .uuid()
        .exists(async (db, value) => {
          const find = await db.from('role_permissions').where('id', value).first()
          return !find
        })
    ),
  })
)

export const special_permission_validator = vine.compile(
  vine.object({
    // user_id: vine
    //   .string()
    //   .uuid()
    //   .exists(async (db, value) => {
    //     const find = await db.from('users').where('id', value).first()
    //     return find
    //   }),
    permissions: vine
      .array(
        vine.object({
          module: vine.string().minLength(3).maxLength(25),
          actions: vine.array(vine.enum(Object.values(PERMISSION_ACTIONS))).minLength(1),
        })
      )
      .minLength(1),
  })
)
