/* eslint-disable @typescript-eslint/naming-convention */
import { main_stock_details_validator } from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import SupplyDetail from '#models/supply_detail'
import SupplyHeader from '#models/supply_header'
import api_response from '#utils/api_response'

export default class SupplyDetailsController {
  async update({ request, response }: HttpContext) {
    const supply_header_id = request.param('id')
    const { details } = await request.validateUsing(main_stock_details_validator)

    try {
      //
      const supply_header_find = await SupplyHeader.findBy('id', supply_header_id)
      if (!supply_header_find)
        return response.notFound(api_response().error('No main stock header found.'))
      /**
       * update main stock header
       */

      // get all supply details
      const supply_details = await SupplyDetail.query()
        .where('supply_header_id', supply_header_id)
        .select(['id', 'main_stock_id'])

      // delete all supply details
      const _products_ids = new Set(details.map((pid) => pid.main_stock_id))
      const products_to_delete = supply_details
        .filter((pid) => !_products_ids.has(pid.mainStockId))
        .map((item) => item.id)

      const inputs = details.map((detail) => ({
        mainStockId: detail.main_stock_id,
        qt: detail.qt,
        price: detail.price,
        supplyHeaderId: supply_header_id,
      }))

      const [_, created] = await Promise.all([
        SupplyDetail.query().whereIn('id', products_to_delete).delete(),
        SupplyDetail.updateOrCreateMany(['supplyHeaderId', 'mainStockId'], inputs),
      ])

      return response.created(api_response().success(created))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  // async destroy({ request, response }: HttpContext) {
  //   try {
  //     const supply_header_find = await SupplyHeader.findBy('id', request.param('id'))
  //     if (!supply_header_find)
  //       return response.notFound(api_response().error('No supply header found.'))

  //     await supply_header_find.delete()
  //     return response.created(api_response().success(null, 'Supply header deleted.'))
  //   } catch (error) {
  //     return response.status(error.status || 501).json(api_response().error(error.message))
  //   }
  // }
}
