/* eslint-disable @typescript-eslint/naming-convention */
import { onTransactionValidator } from '#validators/transaction'
import TransactionService from '#services/transaction.service'
import logger from '@adonisjs/core/services/logger'
import { HttpContext } from '@adonisjs/core/http'
import api_response from '#utils/api_response'
import Transaction from '#models/transaction'
import { inject } from '@adonisjs/core'

@inject()
export default class TransactionsController {
  // constructor(readonly transaction_service: transaction_instance) { }
  //
  async index({ request, response, auth }: HttpContext) {
    try {
      const is_admin = request.param('is_admin')
      const { page = 1, limit = 10 } = request.only(['page', 'limit'])

      //1.
      const query = Transaction.query()
      // .where('user_id', auth.user!.id)
      // .if(type, (search_q) => {
      //   search_q.where('type', type)
      // })
      // .if(status, (status_q) => {
      //   status_q.where('status', status)
      // })
      // .if(beneficiary_id, (benif_q) => {
      //   benif_q.where('beneficiary_id', beneficiary_id)
      // })

      //2.
      if (!is_admin) {
        query.where('issuer_id', auth.user!.id)
      }
      // else {
      //   query.if(beneficiary_id, (search_q) => {
      //     search_q.where('beneficiary_id', beneficiary_id)
      //   })
      // }

      //3.
      const transactions = await query
        .preload('issuer', (issuer) => {
          issuer.select('id', 'full_name', 'email')
        })
        .preload('beneficiary', (beneficiary) => {
          beneficiary.select('id', 'full_name', 'email')
        })
        .orderBy('created_at', 'desc')
        .paginate(page, limit)

      //4.
      return response.ok(api_response().success(transactions))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }

  //
  async show({ request, response, auth }: HttpContext) {
    try {
      //1.
      const is_admin = request.param('is_admin')
      const id = request.param('id')

      //2.
      const query = Transaction.query().where('id', id)
      if (!is_admin) {
        query.where('issuer_id', auth.user!.id)
      }

      const transaction = await query
        .preload('issuer', (issuer) => {
          issuer.select('id', 'full_name', 'email', 'phone')
        })
        .preload('beneficiary', (beneficiary) => {
          beneficiary.select('id', 'full_name', 'email', 'phone')
        })
        .firstOrFail()

      //
      return response.ok(api_response().success(transaction))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }

  // store

  async store({ request, response, auth }: HttpContext) {
    const is_admin = request.param('is_admin')
    const user_auth = auth.user!

    const payload = await request.validateUsing(onTransactionValidator, {
      meta: {
        issuer_id: auth.user!.id,
      },
    })

    try {
      const sale_payment_verified = await TransactionService.verify_sale_payment(
        {
          id: payload.sale_id!,
          order_id: user_auth.id,
          is_admin,
        },
        payload.amount
      )

      if (!sale_payment_verified.status)
        return response.badRequest(api_response().error(sale_payment_verified.message))

      // make transaction
      const { sale, balance } = sale_payment_verified.data!
      const trans_result = await TransactionService.sale_payment_transaction(
        sale,
        payload.amount,
        balance,
        is_admin
      )

      if (!trans_result.status)
        return response.badRequest(api_response().error(trans_result.message))

      return response.created(api_response().success(null, trans_result.message))
    } catch (error) {
      logger.error(error.message)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }

  //cancel transaction
  // async cancel({ request, response, auth }: HttpContext) {
  //   try {
  //     const id = request.param('id')

  //     //1.
  //     const transaction_found = await Transaction.query().where('id', id).first()
  //     if (transaction_found?.userId !== auth.user!.id) {
  //       return response.unauthorized(api_response().error('You are not authorized to cancel this transaction'))
  //     }

  //     //2.
  //     await transaction_found.merge({
  //       status: E_TRANSACTION_STATUS.CANCELLED
  //     }).save()

  //     //3.
  //     return response.ok(api_response().success(null, 'Transaction cancelled successfully'))
  //   } catch (error) {
  //     logger.error(error.message)
  //     return response.status(error.status || 500).json(api_response().error('Something went wrong'))
  //   }
  // }
}
