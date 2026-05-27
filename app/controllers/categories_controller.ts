/* eslint-disable @typescript-eslint/naming-convention */
import { category_validator, update_category_validator } from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import api_response from '#utils/api_response'
import Category from '#models/category'

export default class CategoriesController {
  async index({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])

      const query = Category.query().if(q, (search_q) => {
        search_q.whereILike('name', q)
      })
      const roles = await query.orderBy('created_at', 'desc').paginate(page, limit)
      return response.ok(api_response().success(roles))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(category_validator)
    try {
      const role = await Category.create(payload)
      return response.created(api_response().success(role, 'Category created successfully'))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update({ request, response }: HttpContext) {
    const category_id = request.param('id')
    const payload = await request.validateUsing(update_category_validator, {
      meta: {
        id: category_id,
      },
    })

    try {
      // -:: 1
      const role_find = await Category.findBy('id', category_id)
      if (!role_find) return response.notFound(api_response().error('No category found.'))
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
      const role_find = await Category.findBy('id', request.param('id'))
      if (!role_find) return response.notFound(api_response().error('Role not found.'))

      await role_find.delete()
      return response.created(api_response().success(null, 'Role deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
