import { E_SALE_STATUS, E_TRANSACTION_ACTION } from '#utils/enums'
import vine from '@vinejs/vine'

export const onTransactionValidator = vine.withMetaData<{ issuer_id: string }>().compile(
  vine.object({
    amount: vine.number(),
    action: vine.enum(Object.values(E_TRANSACTION_ACTION)),
    beneficiary_id: vine
      .string()
      .uuid()
      .exists(async (db, value, field) => {
        const find = await db
          .from('users')
          .where('id', value)
          .andWhere('id', '!=', field.meta.issuer_id)
          .andWhere('status', true)
          .first()
        return find
      })
      .optional()
      .requiredWhen('action', '=', E_TRANSACTION_ACTION.TRANSFER),
    sale_id: vine
      .string()
      .uuid()
      .exists(async (db, value, field) => {
        const find = await db
          .from('sales')
          .where('id', value)
          .andWhere('seller_id', field.meta.issuer_id)
          .andWhere('status', '!=', E_SALE_STATUS.CANCELLED)
          .andWhere('is_paid', false)
          .first()
        return find
      })
      .optional()
      .requiredWhen('action', '=', E_TRANSACTION_ACTION.SELL),
    comment: vine.string().optional(),
  })
)
