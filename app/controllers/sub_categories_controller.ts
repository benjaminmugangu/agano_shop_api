/* eslint-disable @typescript-eslint/naming-convention */
import { sub_category_validator, update_category_validator } from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import UtilsService from '#services/utils.service'
import api_response from '#utils/api_response'
import SubCategory from '#models/sub_category'
import { inject } from '@adonisjs/core'

@inject()
export default class SubCategoriesController {
  constructor(readonly utils_service: UtilsService) {}

  search_columns = ['designation', 'description']
  preload_names = ['category']

  async index({ request, response }: HttpContext) {
    try {
      const {
        page = 1,
        limit = 10,
        q = '',
        category_id,
      } = request.only(['page', 'limit', 'q', 'category_id'])
      const query = SubCategory.query().if(q, (search_q) => {
        this.search_columns.forEach((column) => {
          search_q.orWhereILike(column, `%${q}%`)
        })
      })

      if (category_id) {
        query.where('category_id', category_id)
      }

      this.utils_service.apply_nested_preloads(query, this.preload_names)
      const roles = await query.orderBy('created_at', 'desc').paginate(page, limit)
      return response.ok(api_response().success(roles))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(sub_category_validator)
    try {
      const role = await SubCategory.create(payload)
      return response.created(api_response().success(role, 'Sub category created successfully'))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update({ request, response }: HttpContext) {
    const sub_category_id = request.param('id')
    const payload = await request.validateUsing(update_category_validator, {
      meta: {
        id: sub_category_id,
      },
    })

    try {
      // -:: 1
      const role_find = await SubCategory.findBy('id', sub_category_id)
      if (!role_find) return response.notFound(api_response().error('Sub category not found.'))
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
      const role_find = await SubCategory.findBy('id', request.param('id'))
      if (!role_find) return response.notFound(api_response().error('Sub category not found.'))

      await role_find.delete()
      return response.created(api_response().success(null, 'Sub category deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
