/* eslint-disable @typescript-eslint/naming-convention */
import CashRegisterService from '#services/cash_register.service'
import type { HttpContext } from '@adonisjs/core/http'
import api_response from '#utils/api_response'
import Transaction from '#models/transaction'
import UserWallet from '#models/user_wallet'
import Sale from '#models/sale'
import { inject } from '@adonisjs/core'
import Wallet from '#models/wallet'
import { DateTime } from 'luxon'
import {
  E_TRANSACTION_TYPE,
  E_TRANSACTION_STATUS,
  E_SALE_STATUS,
} from '#utils/enums'

@inject()
export default class CashRegistersController {
  constructor(public service: CashRegisterService) {}

  async get_balance({ request, response, auth }: HttpContext) {
    try {
      const is_admin = !!request.param('is_admin')
      const auth_user = auth.use('api').user!

      const {
        start_at,
        end_at,
        page = 1,
        limit = 15,
        action,
      } = request.only(['start_at', 'end_at', 'page', 'limit', 'action'])

      // ── Date range ────────────────────────────────────────────
      let startAt: DateTime = DateTime.now().minus({ days: 30 }).startOf('day')
      let endAt: DateTime = DateTime.now().endOf('day')

      if (start_at) {
        if (!this.service.verify_date(start_at, end_at)) {
          return response.badRequest(api_response().error('Invalid date range.'))
        }
        const interval = this.service.get_interval_data(start_at, end_at)
        const parsedStart = DateTime.fromISO(interval.start_at).startOf('day')
        const parsedEnd = DateTime.fromISO(interval.end_at).endOf('day')
        if (!parsedStart.isValid || !parsedEnd.isValid) {
          return response.badRequest(api_response().error('Invalid date range.'))
        }
        startAt = parsedStart
        endAt = parsedEnd
      }

      const pageNum = Math.max(1, Number(page) || 1)
      const limitNum = Math.min(50, Math.max(1, Number(limit) || 15))
      const offset = (pageNum - 1) * limitNum

      const dateRange: [Date, Date] = [startAt.toJSDate(), endAt.toJSDate()]

      // ── Wallet / cash register ────────────────────────────────
      const cashModel = is_admin ? Wallet : UserWallet
      const cash_register = await cashModel
        .query()
        .if(!is_admin, (q) => q.where('user_id', auth_user.id))
        .first()

      // ── KPI: entrées & sorties in the period ──────────────────
      const baseQuery = () =>
        Transaction.query()
          .where('issuer_id', auth_user.id)
          .where('status', E_TRANSACTION_STATUS.APPROVED)
          .whereBetween('created_at', dateRange)
          .if(action, (q) => q.where('action', action))

      const [[inputRow], [outputRow], [debtRow], [totalRow]] = await Promise.all([
        baseQuery().where('type', E_TRANSACTION_TYPE.INPUT).sum('amount as total'),
        baseQuery().where('type', E_TRANSACTION_TYPE.OUTPUT).sum('amount as total'),
        // Total unpaid balance (dette)
        Sale.query()
          .where('type_seller', is_admin ? 'manager' : 'user')
          .if(!is_admin, (q) => q.where('seller_id', auth_user.id))
          .where('is_paid', false)
          .whereNot('status', E_SALE_STATUS.CANCELLED)
          .sum('balance as total'),
        // Total count for pagination
        Transaction.query()
          .where('issuer_id', auth_user.id)
          .whereBetween('created_at', dateRange)
          .if(action, (q) => q.where('action', action))
          .count('* as total'),
      ])

      // ── Paginated transactions ────────────────────────────────
      const transactions = await Transaction.query()
        .where('issuer_id', auth_user.id)
        .whereBetween('created_at', dateRange)
        .if(action, (q) => q.where('action', action))
        .preload('issuer', (q) => q.select(['id', 'full_name', 'username']))
        .orderBy('created_at', 'desc')
        .offset(offset)
        .limit(limitNum)

      const totalCount = Number(totalRow?.$extras?.total || 0)

      return response.ok(
        api_response().success({
          period: {
            start_at: startAt.toISODate(),
            end_at: endAt.toISODate(),
          },
          cash_register,
          kpis: {
            balance: Number(cash_register?.balance || 0),
            total_input: Number(inputRow?.$extras?.total || 0),
            total_output: Number(outputRow?.$extras?.total || 0),
            total_debt: Number(debtRow?.$extras?.total || 0),
          },
          transactions,
          meta: {
            total: totalCount,
            page: pageNum,
            per_page: limitNum,
            last_page: Math.ceil(totalCount / limitNum),
          },
        })
      )
    } catch (error) {
      return response.status(error.status || 500).json(api_response().error(error.message))
    }
  }

  async create_expense({ request, response, auth }: HttpContext) {
    try {
      const auth_user = auth.use('api').user!
      const { amount, comment, action = 'withdrawal' } = request.only(['amount', 'comment', 'action'])

      if (!amount || Number(amount) <= 0) {
        return response.badRequest(api_response().error('Le montant doit être supérieur à 0'))
      }

      // Create expense transaction
      const transaction = await Transaction.create({
        issuer_id: auth_user.id,
        type: E_TRANSACTION_TYPE.OUTPUT,
        action: action,
        amount: Number(amount),
        comment: comment ?? 'Dépense manuelle',
        status: E_TRANSACTION_STATUS.APPROVED,
        of: 'user',
      })

      // Update wallet balance
      await Transaction.init_user_wallet(transaction)

      return response.created(api_response().success(transaction, 'Dépense enregistrée avec succès'))
    } catch (error) {
      return response.status(500).json(api_response().error(error.message))
    }
  }
}
