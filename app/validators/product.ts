/* eslint-disable @typescript-eslint/naming-convention */
import vine from '@vinejs/vine'

/* -------------------------------- Category -------------------------------- */
export const category_validator = vine.compile(
  vine.object({
    designation: vine
      .string()
      .minLength(2)
      .maxLength(100)
      .unique(async (db, value) => {
        const find = await db.from('categories').where('designation', value).first()
        return !find
      }),
    description: vine.string().optional(),
  })
)

export const update_category_validator = vine.withMetaData<{ id: string }>().compile(
  vine.object({
    designation: vine
      .string()
      .minLength(2)
      .maxLength(100)
      .exists(async (db, value, field) => {
        const find = await db
          .from('categories')
          .where('designation', value)
          .andWhereNot('id', field.meta.id)
          .first()
        return !find
      })
      .optional()
      .requiredIfMissing(['description']),
    description: vine.string().optional(),
  })
)

/* -------------------------------- Sub Category -------------------------------- */

export const sub_category_validator = vine.compile(
  vine.object({
    designation: vine
      .string()
      .minLength(2)
      .maxLength(100)
      .exists(async (db, value) => {
        const find = await db.from('categories').where('designation', value).first()
        return !find
      }),
    category_id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db.from('categories').where('id', value).first()
        return find
      }),
    description: vine.string().optional(),
  })
)

export const sub_update_category_validator = vine.withMetaData<{ id: string }>().compile(
  vine.object({
    designation: vine
      .string()
      .minLength(2)
      .maxLength(50)
      .exists(async (db, value, field) => {
        const find = await db
          .from('sub_categories')
          .where('designation', value)
          .andWhereNot('id', field.meta.id)
          .first()
        return !find
      })
      .optional()
      .requiredIfMissing(['description']),
    category_id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db.from('categories').where('id', value).first()
        return find
      })
      .optional(),
    description: vine.string().optional(),
  })
)

/* -------------------------------- Products -------------------------------- */

export const products_validator = vine.compile(
  vine.object({
    designation: vine
      .string()
      .minLength(2)
      .maxLength(50)
      .unique(async (db, value) => {
        const find = await db.from('products').where('designation', value).first()
        return !find
      }),
    description: vine.string().maxLength(255).optional(),
    sub_category_id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db.from('sub_categories').where('id', value).first()
        return find
      }),
    characteristics: vine.array(vine.record(vine.string())).optional(),
    min_price: vine.number().positive(),
    max_price: vine.number().positive(),
  })
)

export const products_update_validator = vine.withMetaData<{ id: string }>().compile(
  vine.object({
    designation: vine
      .string()
      .minLength(2)
      .maxLength(50)
      .exists(async (db, value, field) => {
        const find = await db
          .from('products')
          .where('designation', value)
          .andWhereNot('id', field.meta.id)
          .first()
        return !find
      })
      .optional()
      .requiredIfAnyMissing(['description', 'sub_category_id', 'characteristics']),
    sub_category_id: vine
      .string()
      .uuid()
      .exists(async (db, value, field) => {
        const find = await db
          .from('sub_categories')
          .where('id', value)
          .whereNot('id', field.meta.id)
          .first()
        return find
      })
      .optional(),
    description: vine.string().optional(),
    characteristics: vine.array(vine.record(vine.string())).optional(),
    min_price: vine.number().min(1).positive().optional(),
    max_price: vine.number().min(1).positive().optional(),
  })
)

/* ------------------------------- MAIN STOCK ------------------------------- */

export const main_stock_validator = vine.compile(
  vine.object({
    id: vine
      .string()
      .uuid()
      .exists(async (db, value) => {
        const find = await db
          .from('supply_headers')
          .where('id', value)
          .andWhere('status', 0)
          .first()
        return find
      })
      .optional(),
    header: vine.object({
      label: vine.string().minLength(2).maxLength(50),
      description: vine.string().maxLength(255).optional(),
      supplier_info: vine.object({
        name: vine.string().minLength(2).maxLength(50),
        phone_number: vine.string().mobile().optional(),
        email: vine.string().optional(),
        address: vine.string().optional(),
      }),
      date_of_issue: vine.date({
        formats: ['DD-MM-YYYY'],
      }),
    }),
    details: vine
      .array(
        vine.object({
          main_stock_id: vine
            .string()
            .uuid()
            .exists(async (db, value) => {
              const find = await db.from('main_stocks').where('id', value).first()
              return find
            }),
          qt: vine.number().positive().min(1),
          price: vine.number().positive(),
        })
      )
      .distinct('main_stock_id')
      .minLength(1)
      .maxLength(100),
  })
)

export const update_main_stock_validator = vine.compile(
  vine.object({
    status: vine.enum([1, -1]),
  })
)

export const main_stock_details_validator = vine.compile(
  vine.object({
    details: vine.array(
      vine.object({
        main_stock_id: vine.string().uuid(),
        qt: vine.number(),
        price: vine.number(),
      })
    ),
  })
)
