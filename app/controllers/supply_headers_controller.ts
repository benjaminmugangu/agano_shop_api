/* eslint-disable @typescript-eslint/naming-convention */
import { T_MAIN_STOCK_SUPPLY_DETAILS_FORMAT, T_SUPPLY_DETAILS_FORMAT } from '#utils/types'
import { main_stock_validator, update_main_stock_validator } from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import SupplyHeader from '#models/supply_header'
import SupplyDetail from '#models/supply_detail'
import api_response from '#utils/api_response'
import MainStock from '#models/main_stock'

export default class SupplyHeadersController {
  async index({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])

      const query = SupplyHeader.query().if(q, (search_q) => {
        search_q.whereILike('label', `%${q}%`)
      })
      const supply_headers = await query
        .withCount('details', (q) => q.as('details_count'))
        .orderBy('created_at', 'desc')
        .paginate(page, limit)
      return response.ok(api_response().success(supply_headers))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async show({ request, response }: HttpContext) {
    try {
      const supply_header_find = await SupplyHeader.findBy('id', request.param('id'))
      if (!supply_header_find)
        return response.notFound(api_response().error('No supply header found.'))

      await supply_header_find.load('details', (q) =>
        q.orderBy('created_at', 'asc').preload('main_stock_product')
      )
      return response.ok(api_response().success(supply_header_find))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response }: HttpContext) {
    const { id, header, details } = await request.validateUsing(main_stock_validator)
    try {
      let supply_header = id
        ? await SupplyHeader.updateOrCreate(
            { id },
            {
              id,
              ...header,
            }
          )
        : await SupplyHeader.create(header)

      // details flow
      const _details = await this.update_details(supply_header.id!, details)

      await supply_header
        .related('details')
        .updateOrCreateMany(_details, ['mainStockId', 'supplyHeaderId'])
      return response.created(api_response().success([], 'Supply header created successfully'))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update({ request, response }: HttpContext) {
    const supply_header_id = request.param('id')
    const payload = await request.validateUsing(update_main_stock_validator)

    try {
      // -:: 1
      const supply_header_find = await SupplyHeader.findBy('id', supply_header_id)
      if (!supply_header_find || supply_header_find.status !== 0)
        return response.notFound(api_response().error('No supply header found.'))
      /**
       * update supply header
       */
      const supply_header = await supply_header_find.merge(payload).save()

      // update main stock
      if (payload.status === 1) {
        await supply_header.load('details')
        await this.supplied(supply_header.id)
      }

      return response.created(api_response().success(supply_header))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  //
  async update_details(
    header_id: string,
    details: T_SUPPLY_DETAILS_FORMAT[]
  ): Promise<T_MAIN_STOCK_SUPPLY_DETAILS_FORMAT[]> {
    try {
      // get all supply details
      const supply_details = await SupplyDetail.query()
        .where('supply_header_id', header_id)
        .select(['id', 'main_stock_id'])

      // delete all supply details
      const _products_ids = new Set(details.map((pid) => pid.main_stock_id))
      const products_to_delete = supply_details
        .filter((pid) => !_products_ids.has(pid.mainStockId))
        .map((item) => item.id)

      const inputs = details.map((detail) => ({
        mainStockId: detail.main_stock_id,
        supplyHeaderId: header_id,
        qt: detail.qt,
        price: detail.price,
      }))

      if (products_to_delete.length > 0) {
        await SupplyDetail.query().whereIn('id', products_to_delete).delete()
      }
      return inputs
    } catch (error) {
      logger.error(error.message)
      return []
    }
  }

  async supplied(id: string) {
    try {
      const supply_details = await SupplyDetail.query()
        .where('supply_header_id', id)
        .select(['main_stock_id', 'qt'])

      // increment main stock
      const main_stock_ids = new Set(supply_details.map((detail) => detail.mainStockId))
      const main_stocks = await MainStock.query()
        .whereIn('id', Array.from(main_stock_ids))
        .select(['id', 'qt'])

      const inputs = main_stocks.map((stock) => ({
        id: stock.id,
        qt: stock.qt + supply_details.find((detail) => detail.mainStockId === stock.id)!.qt,
      }))

      await MainStock.updateOrCreateMany(['id'], inputs)
    } catch (error) {
      logger.error(error.message)
    }
  }

  async destroy({ request, response }: HttpContext) {
    try {
      const supply_header_find = await SupplyHeader.findBy('id', request.param('id'))
      if (!supply_header_find)
        return response.notFound(api_response().error('No supply header found.'))

      await supply_header_find.delete()
      return response.created(api_response().success(null, 'Supply header deleted.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }
}
