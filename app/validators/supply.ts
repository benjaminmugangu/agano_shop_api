/* eslint-disable @typescript-eslint/naming-convention */
import vine from '@vinejs/vine'

export const user_supply_validator = vine.withMetaData<{ id: string }>().compile(
  vine.object({
    id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db
          .from('user_supply_headers')
          .where('id', value)
          .where('status', 0)
          .first()
        return find
      })
      .optional(),
    header: vine.object({
      label: vine.string().minLength(2).maxLength(50).optional().requiredIfMissing('id'),
      description: vine.string().maxLength(255).optional(),
      supplier_info: vine.record(vine.any()).optional().requiredIfMissing('id'),
      provider_origin: vine.enum(['manager', 'user']).optional().requiredIfMissing('provider_id'),
      provider_id: vine
        .string()
        .uuid()
        .exists(async (db, value) => {
          const find = await db.from('users').where('id', value).andWhere('status', true).first()
          return find
        })
        .optional()
        .requiredWhen('provider_origin', '=', 'user'),
      customer_id: vine
        .string()
        .uuid()
        .exists(async (db, value) => {
          const find = await db.from('users').where('id', value).andWhere('status', true).first()
          return find
        })
        .optional(),
      date_of_issue: vine
        .date({
          formats: ['DD-MM-YYYY'],
        })
        .optional()
        .requiredIfMissing('id'),
    }),
    details: vine
      .array(
        vine.object({
          product_id: vine
            .string()
            .uuid()
            .exists(async (db, value) => {
              const find = await db.from('products').where('id', value).first()
              return find
            }),
          qt: vine.number().positive().min(1),
        })
      )
      .distinct('product_id')
      .minLength(1)
      .maxLength(100),
  })
)
export const supplied_validator = vine.compile(
  vine.object({
    status: vine.enum([1, -1]),
  })
)
