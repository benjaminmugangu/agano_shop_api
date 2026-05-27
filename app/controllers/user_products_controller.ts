/* eslint-disable @typescript-eslint/naming-convention */
import type { HttpContext } from '@adonisjs/core/http'
import UserProduct from '#models/user_product'
import api_response from '#utils/api_response'
import Product from '#models/product'

export default class UserProductsController {
  async index({ request, response, auth }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])
      const query = UserProduct.query()
        .where('user_id', auth.user!.id)
        .if(q, (search_q) => {
          search_q.whereHas('product', (product_q) => {
            product_q.whereILike('designation', `%${q}%`).orderBy('designation', 'asc')
          })
        })
      const roles = await query
        .join('products', 'user_products.product_id', 'products.id')
        .select('user_products.*')
        .preload('product')
        .orderBy('products.designation', 'asc')
        .paginate(page, limit)
      return response.ok(api_response().success(roles))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async products_proposal({ request, response }: HttpContext) {
    try {
      const {
        page = 1,
        limit = 10,
        q = '',
        products = `[]`,
      } = request.only(['page', 'limit', 'q', 'products'])

      // verify products

      const transformed = products || []
      const parsed = transformed.replace(/'/g, '"') // fallback fix
      const products_ids = JSON.parse(parsed)

      if (!Array.isArray(products_ids)) {
        return response.badRequest(api_response().error('Invalid products format'))
      }

      const query = Product.query()
        .if(products_ids.length, (_query) => {
          _query.whereNotIn('id', products_ids)
        })
        .if(q, (search_q) => {
          search_q.whereILike('designation', `%${q}%`)
        })

      const main_products = await query.orderBy('designation', 'asc').paginate(page, limit)
      return response.ok(api_response().success(main_products))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async show({ request, response, auth }: HttpContext) {
    try {
      const user_product_find = await UserProduct.query()
        .where('user_id', auth.user!.id)
        .where('id', request.param('id'))
        .first()
      if (!user_product_find)
        return response.notFound(api_response().error('No user product found.'))
      return response.ok(api_response().success(user_product_find))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
