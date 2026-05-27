/* eslint-disable @typescript-eslint/naming-convention */
import { products_update_validator, products_validator } from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import UtilsService from '#services/utils.service'
import api_response from '#utils/api_response'
import { inject } from '@adonisjs/core'
import Product from '#models/product'

@inject()
export default class ProductsController {
  constructor(readonly utils_service: UtilsService) {}

  search_columns = ['designation', 'description']
  preload_names = ['sub_category', 'sub_category.category']

  async index({ request, response }: HttpContext) {
    try {
      const {
        page = 1,
        limit = 10,
        q = '',
        sub_category_id,
      } = request.only(['page', 'limit', 'q', 'sub_category_id'])
      const query = Product.query().if(q, (search_q) => {
        this.search_columns.forEach((column) => {
          search_q.orWhereILike(column, `%${q}%`)
        })
      })

      if (sub_category_id) {
        query.where('sub_category_id', sub_category_id)
      }
      this.utils_service.apply_nested_preloads(query, this.preload_names)
      const roles = await query.orderBy('created_at', 'desc').paginate(page, limit)
      return response.status(200).json(api_response().success(roles))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(products_validator)
    try {
      const role = await Product.create(payload)
      return response.created(api_response().success(role, 'Product created successfully'))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update({ request, response }: HttpContext) {
    const product_id = request.param('id')
    const payload = await request.validateUsing(products_update_validator, {
      meta: {
        id: product_id,
      },
    })

    try {
      // -:: 1
      const role_find = await Product.findBy('id', product_id)
      if (!role_find) return response.notFound(api_response().error('No product found.'))
      /**
       * update role
       */
      const role = await role_find.merge(payload).save()
      return response.created(api_response().success(role))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async destroy({ request, response }: HttpContext) {
    try {
      const role_find = await Product.findBy('id', request.param('id'))
      if (!role_find) return response.notFound(api_response().error('Product not found.'))

      await role_find.delete()
      return response.ok(api_response().success(null, 'Product deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
