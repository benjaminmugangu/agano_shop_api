/* eslint-disable @typescript-eslint/naming-convention */
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'

import api_response from '#utils/api_response'
import CashRegisterService from '#services/cash_register.service'

import Sale from '#models/sale'
import Transaction from '#models/transaction'
import SupplyHeader from '#models/supply_header'
import UserSupplyHeader from '#models/user_supply_header'
import MainStock from '#models/main_stock'
import UserProduct from '#models/user_product'
import Wallet from '#models/wallet'
import UserWallet from '#models/user_wallet'

import {
  E_SALE_STATUS,
  E_TRANSACTION_ACTION,
  E_TRANSACTION_ITEM_TYPE,
  E_TRANSACTION_STATUS,
  E_TRANSACTION_TYPE,
} from '#utils/enums'

import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

export default class DashboardController {
  private cashRegisterService = new CashRegisterService()

  async index({ request, response, auth }: HttpContext) {
    try {
      const auth_user = auth.use('api').user!
      const is_admin = !!request.param('is_admin')

      const {
        start_at,
        end_at,
        low_stock_threshold = 5,
        limit = 5,
      } = request.only(['start_at', 'end_at', 'low_stock_threshold', 'limit'])

      // Period
      let startAt: DateTime = DateTime.now().minus({ days: 30 }).startOf('day')
      let endAt: DateTime = DateTime.now().endOf('day')

      if (start_at) {
        if (!this.cashRegisterService.verify_date(start_at, end_at)) {
          return response.badRequest(api_response().error('Invalid date range.'))
        }

        const interval = this.cashRegisterService.get_interval_data(start_at, end_at)

        const parsedStart = DateTime.fromISO(interval.start_at).startOf('day')
        const parsedEnd = DateTime.fromISO(interval.end_at).endOf('day')

        if (!parsedStart.isValid || !parsedEnd.isValid) {
          return response.badRequest(api_response().error('Invalid date range.'))
        }

        startAt = parsedStart
        endAt = parsedEnd
      }

      const threshold = Number(low_stock_threshold) || 5
      const listLimit = Math.min(Math.max(Number(limit) || 5, 1), 30)

      const saleScopeQuery = Sale.query()
        .where('type_seller', is_admin ? 'manager' : 'user')
        .if(!is_admin, (q) => q.where('seller_id', auth_user.id))
        .whereNot('status', E_SALE_STATUS.CANCELLED)
        .whereBetween('created_at', [startAt.toJSDate(), endAt.toJSDate()])

      const transactionSalesScopeQuery = Transaction.query()
        .where('item_type', E_TRANSACTION_ITEM_TYPE.SALE)
        .where('action', E_TRANSACTION_ACTION.SELL)
        .where('type', E_TRANSACTION_TYPE.INPUT)
        .where('status', E_TRANSACTION_STATUS.APPROVED)
        .where('of', is_admin ? 'manager' : 'user')
        .whereBetween('created_at', [startAt.toJSDate(), endAt.toJSDate()])

      const [
        salesAgg,
        transactionsAgg,
        wallet,
        pendingSuppliesCount,
        lowStockCount,
        lastSales,
        lastTransactions,
        pendingSupplies,
        salesByDay,
      ] = await Promise.all([
        // Sales count + unpaid balance total
        (async () => {
          const [countRow] = await saleScopeQuery.clone().count('* as total')
          const [unpaidRow] = await saleScopeQuery
            .clone()
            .where('is_paid', false)
            .sum('balance as total')

          return {
            sales_count: Number(countRow?.$extras?.total || 0),
            unpaid_balance_total: Number(unpaidRow?.$extras?.total || 0),
          }
        })(),

        // Sales amount (from transactions)
        (async () => {
          const [row] = await transactionSalesScopeQuery.clone().sum('amount as total')
          return {
            sales_amount: Number(row?.$extras?.total || 0),
          }
        })(),

        // Wallet balance
        (async () => {
          const model = is_admin ? Wallet : UserWallet
          const found = await model
            .query()
            .if(!is_admin, (q) => q.where('user_id', auth_user.id))
            .first()
          return found
        })(),

        // Pending supplies
        (async () => {
          if (is_admin) {
            const [supplyHeaderRow, userSupplyRow] = await Promise.all([
              SupplyHeader.query().where('status', 0).count('* as total'),
              UserSupplyHeader.query().where('status', 0).count('* as total'),
            ])

            const a = Number(supplyHeaderRow?.[0]?.$extras?.total || 0)
            const b = Number(userSupplyRow?.[0]?.$extras?.total || 0)
            return a + b
          }

          const [row] = await UserSupplyHeader.query()
            .where('status', 0)
            .where((q) => {
              q.where('customer_id', auth_user.id).orWhere('provider_id', auth_user.id)
            })
            .count('* as total')

          return Number(row?.$extras?.total || 0)
        })(),

        // Low stock count
        (async () => {
          const model = is_admin ? MainStock : UserProduct
          const query = model
            .query()
            .where('qt', '<=', threshold)
            .if(!is_admin, (q) => q.where('user_id', auth_user.id))

          const [row] = await query.count('* as total')
          return Number(row?.$extras?.total || 0)
        })(),

        // Last sales
        (async () => {
          const query = Sale.query()
            .select([
              'id',
              'invoice_id',
              'seller_id',
              'type_seller',
              'total_price',
              'balance',
              'is_paid',
              'status',
              'created_at',
            ])
            .where('type_seller', is_admin ? 'manager' : 'user')
            .if(!is_admin, (q) => q.where('seller_id', auth_user.id))
            .whereNot('status', E_SALE_STATUS.CANCELLED)
            .whereBetween('created_at', [startAt.toJSDate(), endAt.toJSDate()])
            .orderBy('created_at', 'desc')
            .limit(listLimit)

          if (is_admin) query.preload('seller')
          return await query
        })(),

        // Last transactions — admin sees all system-wide, seller sees own only
        (async () => {
          const query = Transaction.query()
            .select(['id', 'issuer_id', 'amount', 'type', 'action', 'status', 'comment', 'created_at'])
            .preload('issuer', (q) => q.select(['id', 'full_name', 'username']))
            .if(!is_admin, (q) => q.where('issuer_id', auth_user.id))
            .orderBy('created_at', 'desc')
            .limit(listLimit)
          return await query
        })(),

        // Pending supplies list
        (async () => {
          const query = UserSupplyHeader.query()
            .where('status', 0)
            .if(!is_admin, (q) => {
              q.where((sub) => {
                sub.where('customer_id', auth_user.id).orWhere('provider_id', auth_user.id)
              })
            })
            .preload('provider')
            .preload('customer')
            .withCount('details')
            .as('item_count')
            .orderBy('created_at', 'desc')
            .limit(listLimit)

          return await query
        })(),

        // Sales by day chart
        (async () => {
          const rows = await db
            .from('transactions')
            .select(db.raw('DATE(created_at) as date'))
            .sum('amount as amount')
            .count('* as count')
            .where('item_type', E_TRANSACTION_ITEM_TYPE.SALE)
            .where('action', E_TRANSACTION_ACTION.SELL)
            .where('type', E_TRANSACTION_TYPE.INPUT)
            .where('status', E_TRANSACTION_STATUS.APPROVED)
            .where('of', is_admin ? 'manager' : 'user')
            .whereBetween('created_at', [startAt.toJSDate(), endAt.toJSDate()])
            .groupByRaw('DATE(created_at)')
            .orderBy('date', 'asc')

          return rows.map((r: any) => ({
            date: r.date,
            amount: Number(r.amount || 0),
            count: Number(r.count || 0),
          }))
        })(),
      ])

      return response.ok(
        api_response().success({
          period: {
            start_at: startAt.toISODate(),
            end_at: endAt.toISODate(),
          },
          viewer: {
            is_admin,
            user_id: auth_user.id,
          },
          kpis: {
            sales_amount: transactionsAgg.sales_amount,
            sales_count: salesAgg.sales_count,
            unpaid_balance_total: salesAgg.unpaid_balance_total,
            cash_balance: Number(wallet?.balance || 0),
            pending_supply_requests: pendingSuppliesCount,
            low_stock_count: lowStockCount,
          },
          lists: {
            last_sales: lastSales,
            last_transactions: lastTransactions,
            pending_supplies: pendingSupplies,
          },
          charts: {
            sales_by_day: salesByDay,
          },
          alerts: {
            low_stock: {
              threshold,
              count: lowStockCount,
            },
          },
        })
      )
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }
}
