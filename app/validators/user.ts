/* eslint-disable @typescript-eslint/naming-convention */
import vine from '@vinejs/vine'

//  ROLE
export const create_user_validator = vine.compile(
  vine.object({
    full_name: vine.string(),
    email: vine.string().email(),
    // .unique(async (db, value) => {
    //   const find = await db.from('users').where('email', value).first()
    //   return !find
    // })
    phone_number: vine.string().optional(),
    avatar: vine.string().optional(),
    role_id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db.from('roles').where('id', value).first()
        return find
      }),
  })
)

export const user_change_password_validator = vine.compile(
  vine.object({
    hold_password: vine.string(),
    password: vine.string().confirmed({
      confirmationField: 'password_confirmation',
    }),
  })
)

export const user_change_role_validator = vine.compile(
  vine.object({
    role_id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db.from('roles').where('id', value).first()
        return find
      }),
  })
)

export const user_update_validator = vine.withMetaData<{ id: string }>().compile(
  vine.object({
    full_name: vine.string().optional().requiredIfAnyMissing(['email', 'phone_number', 'avatar']),
    email: vine
      .string()
      .email()
      .unique(async (db, value, field) => {
        const find = await db
          .from('users')
          .whereNot('id', field.meta.id)
          .where('email', value)
          .first()
        return !find
      })
      .optional(),
    phone_number: vine.string().optional(),
    avatar: vine.string().optional(),
  })
)

export const user_change_status_validator = vine.compile(
  vine.object({
    status: vine.boolean(),
  })
)
