/* eslint-disable @typescript-eslint/naming-convention */
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import api_response from '#utils/api_response'
import MainStock from '#models/main_stock'
import db from '@adonisjs/lucid/services/db'
import { E_SALE_STATUS } from '#utils/enums'

export default class InventoryController {
  /**
   * GET /api/v1/inventory
   * List all main-stock products enriched with:
   *  - qty_sold  (from paid sale_details only)
   *  - qty_supplied (from supply_details via main_stocks)
   *  - stock_value, revenue, cost, profit
   *  - stock_state: disponible | faible | rupture
   */
  async index({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])

      // 1. Paginated main stocks with products
      const stocks = await MainStock.query()
        .preload('product', (pq) => {
          pq.preload('sub_category', (sq) => sq.select('id', 'designation'))
        })
        .if(q, (sq) => {
          sq.whereHas('product', (pq) => {
            pq.whereILike('designation', `%${q}%`)
          })
        })
        .orderBy('updated_at', 'desc')
        .paginate(page, limit)

      const productIds = stocks.all().map((s) => s.productId)

      if (!productIds.length) {
        return response.ok(api_response().success({ meta: stocks.getMeta(), data: [] }))
      }

      // 2. qty_sold + revenue per product (paid sales only)
      const salesAgg: any[] = await db
        .from('sale_details as sd')
        .join('sales as s', 's.id', 'sd.sale_id')
        .select(
          'sd.product_id',
          db.raw('SUM(sd.qt) as qty_sold'),
          db.raw('SUM(sd.price * sd.qt) as revenue')
        )
        .whereIn('sd.product_id', productIds)
        .where('s.status', E_SALE_STATUS.PAID)
        .groupBy('sd.product_id')

      // 3. qty_supplied + cost per product (via main_stocks)
      const supplyAgg: any[] = await db
        .from('supply_details as supp')
        .join('main_stocks as ms', 'ms.id', 'supp.main_stock_id')
        .select(
          'ms.product_id',
          db.raw('SUM(supp.qt) as qty_supplied'),
          db.raw('SUM(supp.price * supp.qt) as total_cost')
        )
        .whereIn('ms.product_id', productIds)
        .groupBy('ms.product_id')

      // 4. Build lookup maps
      const salesMap = new Map(salesAgg.map((r) => [r.product_id, r]))
      const supplyMap = new Map(supplyAgg.map((r) => [r.product_id, r]))

      // 5. Enrich each stock entry
      const enriched = stocks.all().map((stock) => {
        const sale = salesMap.get(stock.productId) || {}
        const supply = supplyMap.get(stock.productId) || {}

        const qty_sold = Number(sale.qty_sold || 0)
        const qty_supplied = Number(supply.qty_supplied || 0)
        const revenue = Number(sale.revenue || 0)
        const total_cost = Number(supply.total_cost || 0)
        const stock_value = stock.qt * (stock.min_price || 0)
        const profit = revenue - total_cost
        const stock_state =
          stock.qt === 0 ? 'rupture' : stock.qt <= 5 ? 'faible' : 'disponible'

        return {
          ...stock.serialize(),
          qty_sold,
          qty_supplied,
          stock_value,
          revenue,
          total_cost,
          profit,
          stock_state,
        }
      })

      return response.ok(api_response().success({ meta: stocks.getMeta(), data: enriched }))
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }

  /**
   * GET /api/v1/inventory/:id  (main_stock id)
   * Single product inventory detail + full movement history
   */
  async show({ request, response }: HttpContext) {
    try {
      const id = request.param('id')

      const stock = await MainStock.query()
        .where('id', id)
        .preload('product', (pq) => {
          pq.preload('sub_category', (sq) => sq.select('id', 'designation'))
        })
        .firstOrFail()

      const [salesAgg, supplyAgg, salesMovements, supplyMovements] = await Promise.all([
        // Total sold + revenue
        db
          .from('sale_details as sd')
          .join('sales as s', 's.id', 'sd.sale_id')
          .select(
            db.raw('SUM(sd.qt) as qty_sold'),
            db.raw('SUM(sd.price * sd.qt) as revenue')
          )
          .where('sd.product_id', stock.productId)
          .where('s.status', E_SALE_STATUS.PAID)
          .first(),

        // Total supplied + cost
        db
          .from('supply_details as supp')
          .join('main_stocks as ms', 'ms.id', 'supp.main_stock_id')
          .select(
            db.raw('SUM(supp.qt) as qty_supplied'),
            db.raw('SUM(supp.price * supp.qt) as total_cost')
          )
          .where('ms.product_id', stock.productId)
          .first(),

        // Sales movements
        db
          .from('sale_details as sd')
          .join('sales as s', 's.id', 'sd.sale_id')
          .join('users as u', 'u.id', 's.seller_id')
          .select(
            'sd.id',
            'sd.qt',
            'sd.price',
            'sd.discount',
            's.invoice_id',
            's.customer_info',
            's.status',
            'u.full_name as seller_name',
            's.created_at as date'
          )
          .where('sd.product_id', stock.productId)
          .where('s.status', E_SALE_STATUS.PAID)
          .orderBy('s.created_at', 'desc')
          .limit(100),

        // Supply movements
        db
          .from('supply_details as supp')
          .join('main_stocks as ms', 'ms.id', 'supp.main_stock_id')
          .join('supply_headers as sh', 'sh.id', 'supp.supply_header_id')
          .select(
            'supp.id',
            'supp.qt',
            'supp.price',
            'sh.label',
            'sh.supplier_info',
            'sh.status',
            'sh.date_of_issue as date'
          )
          .where('ms.product_id', stock.productId)
          .orderBy('sh.created_at', 'desc')
          .limit(100),
      ])

      const qty_sold = Number(salesAgg?.qty_sold || 0)
      const qty_supplied = Number(supplyAgg?.qty_supplied || 0)
      const revenue = Number(salesAgg?.revenue || 0)
      const total_cost = Number(supplyAgg?.total_cost || 0)
      const stock_value = stock.qt * (stock.min_price || 0)
      const profit = revenue - total_cost
      const initial_stock = Math.max(0, stock.qt + qty_sold - qty_supplied)
      const stock_state =
        stock.qt === 0 ? 'rupture' : stock.qt <= 5 ? 'faible' : 'disponible'

      return response.ok(
        api_response().success({
          stock: stock.serialize(),
          stats: {
            qty_in_stock: stock.qt,
            initial_stock,
            qty_sold,
            qty_supplied,
            stock_value,
            revenue,
            total_cost,
            profit,
            stock_state,
          },
          movements: {
            sales: salesMovements,
            supplies: supplyMovements,
          },
        })
      )
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }
}
