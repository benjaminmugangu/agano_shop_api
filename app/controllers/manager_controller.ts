/* eslint-disable @typescript-eslint/naming-convention */
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import api_response from '#utils/api_response'
import { DateTime } from 'luxon'
import Transaction from '#models/transaction'
import Sale from '#models/sale'
import User from '#models/user'
import db from '@adonisjs/lucid/services/db'
import {
  E_SALE_STATUS,
  E_TRANSACTION_ACTION,
  E_TRANSACTION_STATUS,
  E_TRANSACTION_TYPE,
} from '#utils/enums'

export default class ManagerController {
  /**
   * GET /api/v1/manager/users-stats
   * All users enriched with their sales stats + profit estimate
   */
  async users_stats({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 20, q = '' } = request.only(['page', 'limit', 'q'])

      // 1. Paginated users
      const users = await User.query()
        .select(['id', 'full_name', 'username', 'email', 'phone_number', 'status', 'role_id', 'created_at'])
        .if(q, (sq) => sq.whereILike('full_name', `%${q}%`).orWhereILike('username', `%${q}%`))
        .preload('role', (rq) => rq.select('id', 'name'))
        .orderBy('created_at', 'desc')
        .paginate(page, limit)

      const userIds = users.all().map((u) => u.id)

      if (!userIds.length) {
        return response.ok(api_response().success({ meta: users.getMeta(), data: [] }))
      }

      // 2. Sales stats per user
      const salesStats: any[] = await db
        .from('sales')
        .select('seller_id')
        .count('* as total_sales')
        .sum('total_price as total_amount')
        .sum('balance as total_unpaid')
        .whereIn('seller_id', userIds)
        .whereNot('status', E_SALE_STATUS.CANCELLED)
        .groupBy('seller_id')

      // 3. Revenue per user (from approved SELL transactions)
      const revenueStats: any[] = await db
        .from('transactions')
        .select('issuer_id')
        .sum('amount as total_revenue')
        .whereIn('issuer_id', userIds)
        .where('action', E_TRANSACTION_ACTION.SELL)
        .where('type', E_TRANSACTION_TYPE.INPUT)
        .where('status', E_TRANSACTION_STATUS.APPROVED)
        .groupBy('issuer_id')

      // 4. Cost estimate per user: SUM(product.min_price × sale_detail.qt)
      const costStats: any[] = await db
        .from('sale_details as sd')
        .join('sales as s', 's.id', 'sd.sale_id')
        .join('products as p', 'p.id', 'sd.product_id')
        .select(
          's.seller_id',
          db.raw('SUM(p.min_price * sd.qt) as total_cost')
        )
        .whereIn('s.seller_id', userIds)
        .whereNot('s.status', E_SALE_STATUS.CANCELLED)
        .groupBy('s.seller_id')

      // 5. Build maps
      const salesMap = new Map(salesStats.map((r) => [r.seller_id, r]))
      const revenueMap = new Map(revenueStats.map((r) => [r.issuer_id, r]))
      const costMap = new Map(costStats.map((r) => [r.seller_id, r]))

      // 6. Enrich users
      const enriched = users.all().map((user) => {
        const s = salesMap.get(user.id) || {}
        const r = revenueMap.get(user.id) || {}
        const c = costMap.get(user.id) || {}

        const total_revenue = Number(r.total_revenue || 0)
        const total_cost = Number(c.total_cost || 0)
        const profit = total_revenue - total_cost

        return {
          ...user.serialize(),
          sales_stats: {
            total_sales: Number(s.total_sales || 0),
            total_amount: Number(s.total_amount || 0),
            total_unpaid: Number(s.total_unpaid || 0),
            total_revenue,
            total_cost,
            profit,
          },
        }
      })

      // 7. Global KPIs
      const [globalSales, globalRevenue, globalProfit] = await Promise.all([
        db.from('sales').whereNot('status', E_SALE_STATUS.CANCELLED).count('* as total').first(),
        db
          .from('transactions')
          .where('action', E_TRANSACTION_ACTION.SELL)
          .where('type', E_TRANSACTION_TYPE.INPUT)
          .where('status', E_TRANSACTION_STATUS.APPROVED)
          .sum('amount as total')
          .first(),
        db
          .from('sale_details as sd')
          .join('sales as s', 's.id', 'sd.sale_id')
          .join('products as p', 'p.id', 'sd.product_id')
          .select(db.raw('SUM(p.min_price * sd.qt) as total_cost'))
          .whereNot('s.status', E_SALE_STATUS.CANCELLED)
          .first(),
      ])

      const global_revenue = Number(globalRevenue?.total || 0)
      const global_cost = Number(globalProfit?.total_cost || 0)

      return response.ok(
        api_response().success({
          meta: users.getMeta(),
          data: enriched,
          kpis: {
            total_users: users.getMeta().total,
            total_sales: Number(globalSales?.total || 0),
            total_revenue: global_revenue,
            total_cost: global_cost,
            total_profit: global_revenue - global_cost,
          },
        })
      )
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }

  /**
   * GET /api/v1/manager/user/:id/activities
   * Full activity for a single user (sales + transactions)
   */
  async user_activities({ request, response }: HttpContext) {
    try {
      const userId = request.param('id')
      const { page = 1, limit = 15, activity_type = 'sales', start_at, end_at } = request.only([
        'page',
        'limit',
        'activity_type',
        'start_at',
        'end_at',
      ])

      // 1. User info (role_id must be selected for the belongsTo preload to work)
      const user = await User.query()
        .where('id', userId)
        .select(['id', 'full_name', 'username', 'email', 'phone_number', 'status', 'role_id'])
        .preload('role', (rq) => rq.select('id', 'name'))
        .firstOrFail()

      // 2. Aggregated stats
      const [salesAgg, revenueAgg, costAgg] = await Promise.all([
        db
          .from('sales')
          .select(
            db.raw('COUNT(*) as total_sales'),
            db.raw('SUM(total_price) as total_amount'),
            db.raw('SUM(balance) as total_unpaid')
          )
          .where('seller_id', userId)
          .whereNot('status', E_SALE_STATUS.CANCELLED)
          .first(),

        db
          .from('transactions')
          .select(db.raw('SUM(amount) as total_revenue'))
          .where('issuer_id', userId)
          .where('action', E_TRANSACTION_ACTION.SELL)
          .where('type', E_TRANSACTION_TYPE.INPUT)
          .where('status', E_TRANSACTION_STATUS.APPROVED)
          .first(),

        db
          .from('sale_details as sd')
          .join('sales as s', 's.id', 'sd.sale_id')
          .join('products as p', 'p.id', 'sd.product_id')
          .select(db.raw('SUM(p.min_price * sd.qt) as total_cost'))
          .where('s.seller_id', userId)
          .whereNot('s.status', E_SALE_STATUS.CANCELLED)
          .first(),
      ])

      const total_revenue = Number(revenueAgg?.total_revenue || 0)
      const total_cost = Number(costAgg?.total_cost || 0)

      const stats = {
        total_sales: Number(salesAgg?.total_sales || 0),
        total_amount: Number(salesAgg?.total_amount || 0),
        total_unpaid: Number(salesAgg?.total_unpaid || 0),
        total_revenue,
        total_cost,
        profit: total_revenue - total_cost,
      }

      // 3. Date range for activities
      let dateRange: [Date, Date] | null = null
      if (start_at) {
        const s = DateTime.fromISO(start_at).startOf('day')
        const e = end_at ? DateTime.fromISO(end_at).endOf('day') : DateTime.now().endOf('day')
        if (s.isValid && e.isValid) dateRange = [s.toJSDate(), e.toJSDate()]
      }

      // 4. Activities — explicitly serialize paginators to avoid nested JSON issues
      let activities: { meta: any; data: any[] } | null = null

      if (activity_type === 'sales') {
        const paginator = await Sale.query()
          .where('seller_id', userId)
          .if(dateRange !== null, (q) => q.whereBetween('created_at', dateRange!))
          .preload('details')
          .orderBy('created_at', 'desc')
          .paginate(page, limit)
        activities = {
          meta: paginator.getMeta(),
          data: paginator.all().map((s) => s.serialize()),
        }
      } else if (activity_type === 'transactions') {
        const paginator = await Transaction.query()
          .where('issuer_id', userId)
          .if(dateRange !== null, (q) => q.whereBetween('created_at', dateRange!))
          .preload('issuer', (iq) => iq.select('id', 'full_name'))
          .orderBy('created_at', 'desc')
          .paginate(page, limit)
        activities = {
          meta: paginator.getMeta(),
          data: paginator.all().map((t) => t.serialize()),
        }
      }

      return response.ok(
        api_response().success({
          user: user.serialize(),
          stats,
          activities,
        })
      )
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }
}
