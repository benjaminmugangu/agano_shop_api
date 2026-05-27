/* eslint-disable @typescript-eslint/naming-convention */
import { E_SALE_STATUS, E_TRANSACTION_ACTION } from '#utils/enums'
import vine from '@vinejs/vine'

export const sale_validator = vine.withMetaData<{ oder_id: string; role: string }>().compile(
  vine.object({
    id: vine.string().uuid().optional(),
    header: vine.object({
      customer_info: vine.object({
        name: vine.string(),
        phone_number: vine.string().optional(),
        address: vine.string().optional(),
      }),
      type_sale: vine.enum([0, 1]),
      discount: vine.number().positive().optional(),
      comment: vine.string().maxLength(200).optional(),
      date_of_issue: vine.any().optional(),
      guarantee: vine.number().positive().optional(),
    }),
    details: vine
      .array(
        vine.object({
          product_id: vine
            .string()
            .uuid()
            .exists(async (db, value, field) => {
              const table = field.data.role === 'user' ? 'user_products' : 'main_stocks'
              const find = await db
                .from(table)
                .where('product_id', value)
                .if(field.data.role === 'user', (uq) => {
                  uq.where('user_id', field.meta.oder_id)
                })
                // .where(
                //   'qt',
                //   '>=',
                //   field.data.details.find((item: any) => item.product_id === value)?.qt
                // )
                .first()
              return find
            }),
          qt: vine.number().positive().min(1),
          price: vine.number().positive(),
          discount: vine.number().positive().optional(),
        })
      )
      .distinct('product_id')
      .minLength(1)
      .maxLength(100),
    amount_paid: vine.number().positive().optional(),
  })
)

export const sale_pay_validator = vine.withMetaData<{ issuer_id: string }>().compile(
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
