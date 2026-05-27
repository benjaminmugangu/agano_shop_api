/* eslint-disable @typescript-eslint/naming-convention */
import vine from '@vinejs/vine'

export const login = vine.compile(
  vine.object({
    email: vine.string().email(),
    password: vine.string(),
  })
)

export const forget_password_validator = vine.compile(
  vine.object({
    email: vine.string().email(),
  })
)

export const reset_password_validator = vine.compile(
  vine.object({
    password: vine.string().confirmed({
      confirmationField: 'password_confirmation',
    }),
  })
)
