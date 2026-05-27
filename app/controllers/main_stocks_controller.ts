/* eslint-disable @typescript-eslint/naming-convention */
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import api_response from '#utils/api_response'
import MainStock from '#models/main_stock'

export default class MainStocksController {
  async index({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])
      const query = MainStock.query().if(q, (search_q) => {
        search_q.whereHas('product', (product_q) => {
          product_q.whereILike('designation', `%${q}%`)
        })
      })
      const roles = await query
        .preload('product', (pq) => {
          pq.preload('sub_category', (sq) => sq.select('id', 'designation'))
        })
        .orderBy('updated_at', 'desc')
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

      const query = MainStock.query()
        .if(products_ids.length, (_query) => {
          _query.whereNotIn('id', products_ids)
        })
        .if(q, (search_q) => {
          search_q.whereHas('product', (product_q) => {
            product_q.whereILike('designation', `%${q}%`).orderBy('designation', 'asc')
          })
        })

      const main_products = await query
        .join('products', 'main_stocks.product_id', 'products.id')
        .select('main_stocks.*')
        .preload('product', (pq) => {
          pq.preload('sub_category', (sq) => sq.select('id', 'designation'))
        })
        .orderBy('products.designation', 'asc')
        .paginate(page, limit)
      return response.ok(api_response().success(main_products))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async show({ request, response }: HttpContext) {
    try {
      const main_stock_find = await MainStock.findBy('id', request.param('id'))
      if (!main_stock_find) return response.notFound(api_response().error('No main stock found.'))
      return response.ok(api_response().success(main_stock_find))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update({ request, response }: HttpContext) {
    const main_stock_id = request.param('id')
    try {
      // -:: 1
      const main_stock_find = await MainStock.findBy('id', main_stock_id)
      if (!main_stock_find) return response.notFound(api_response().error('No main stock found.'))
      /**
       * update main stock
       */
      const main_stock = await main_stock_find
        .merge({
          status: !main_stock_find.status,
        })
        .save()
      return response.created(api_response().success(main_stock))
    } catch (error) {
      logger.error(error.message)
      return response
        .status(error.status || 501)
        .json(api_response().error(`Something went wrong.`))
    }
  }

  async destroy({ request, response }: HttpContext) {
    try {
      const main_stock_find = await MainStock.findBy('id', request.param('id'))
      if (!main_stock_find) return response.notFound(api_response().error('Main stock not found.'))

      await main_stock_find.delete()
      return response.created(api_response().success(null, 'Main stock deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
