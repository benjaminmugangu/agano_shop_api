/* eslint-disable @typescript-eslint/naming-convention */
import {
  E_TRANSACTION_ACTION,
  E_TRANSACTION_ITEM_TYPE,
  E_TRANSACTION_STATUS,
  E_TRANSACTION_TYPE,
} from '#utils/enums'
import { TransactionClientContract } from '@adonisjs/lucid/types/database'
import logger from '@adonisjs/core/services/logger'
import Transaction from '#models/transaction'
import UserWallet from '#models/user_wallet'
import db from '@adonisjs/lucid/services/db'
import Wallet from '#models/wallet'
import Sale from '#models/sale'
import { T_SALE_PAYMENT, T_TRANSACTION, T_WALLET_ORDER } from '#utils/types'

//1.
class TransactionService {
  //sale payment transaction
  async sale_payment_transaction(
    sale: Sale,
    amount: number,
    new_balance: number,
    is_admin: boolean
  ): Promise<{
    status: boolean
    message: string
    data?: Record<string, unknown>
  }> {
    try {
      const process_result = await db.transaction(async (trx) => {
        // const new_balance = total_paid - amount
        await sale
          .merge({
            is_paid: new_balance === 0,
            balance: new_balance,
          })
          .useTransaction(trx)
          .save()

        const transactions: T_TRANSACTION = {
          issuer_id: sale.userId,
          type: E_TRANSACTION_TYPE.INPUT,
          amount,
          action: E_TRANSACTION_ACTION.SELL,
          status: E_TRANSACTION_STATUS.APPROVED,
          item_type: E_TRANSACTION_ITEM_TYPE.SALE,
          item_id: sale.id,
          comment: `Paiement de la vente #${sale.invoice_id} | ${amount} USD`,
          of: is_admin ? 'manager' : 'user',
        }

        // init wallet
        await this.init_wallet(
          {
            id: sale.userId,
            is_admin,
          },
          amount,
          'add',
          transactions,
          trx
        )

        return {
          status: true,
          message: `Sale payment transaction successful, new balance ${new_balance}`,
        }
      })

      return process_result
    } catch (error) {
      logger.error(error.message)
      return {
        status: false,
        message: error.message,
      }
    }
  }

  //
  async init_wallet(
    order: T_WALLET_ORDER,
    amount: number,
    operation: 'add' | 'remove',
    payload_transaction: T_TRANSACTION,
    trx: TransactionClientContract
  ): Promise<{
    status: boolean
    message: string
    data?: Record<string, unknown>
  }> {
    //A.1.
    // const trx = await db.transaction()
    try {
      //B.1.
      const wallet_found = await this.get_wallet(order.id, order.is_admin)
      if (!wallet_found)
        return {
          status: false,
          message: 'Wallet not found',
        }

      //B.3.
      // await db.transaction(async (trx) => {
      const currentBalance = Number((wallet_found as any).balance || 0)
      const delta = Number(amount || 0)

      const new_balance = operation === 'add' ? currentBalance + delta : currentBalance - delta

      await wallet_found
        .merge({
          balance: new_balance,
        })
        .useTransaction(trx)
        .save()

      await this.make_transaction([payload_transaction], trx)
      //B.5.
      return {
        status: true,
        message: 'Wallet updated successfully',
      }
    } catch (error) {
      logger.error(error.message)
      return {
        status: false,
        message: error.message,
      }
    }
  }

  // transfer wallet balance
  async transfer_wallet_balance(
    from: T_WALLET_ORDER,
    to: string,
    amount: number
  ): Promise<{
    status: boolean
    message: string
  }> {
    try {
      //A.1.
      const from_wallet_found = await this.get_wallet(from.id, from.is_admin)
      const fromBalance = Number((from_wallet_found as any)?.balance || 0)

      if (!from_wallet_found || fromBalance < amount)
        return {
          status: false,
          message: from_wallet_found ? `Insufficient balance (${fromBalance})` : 'Wallet not found',
        }

      //A.2.
      const to_wallet = await this.get_wallet(to, false)
      if (!to_wallet)
        return {
          status: false,
          message: 'Beneficiary wallet not found',
        }

      //A.3.
      await db.transaction(async (trx) => {
        const toBalance = Number((to_wallet as any).balance || 0)

        await Promise.all([
          from_wallet_found
            .merge({
              balance: fromBalance - amount,
            })
            .useTransaction(trx)
            .save(),
          to_wallet
            .merge({
              balance: toBalance + amount,
            })
            .useTransaction(trx)
            .save(),
        ])

        // NOTE: "issuer_id" and "beneficiary_id" are USER ids (not wallet ids)
        const transactions: T_TRANSACTION[] = [
          {
            issuer_id: from.id,
            beneficiary_id: to,
            type: E_TRANSACTION_TYPE.OUTPUT,
            amount,
            action: E_TRANSACTION_ACTION.TRANSFER,
            status: E_TRANSACTION_STATUS.APPROVED,
            of: from.is_admin ? 'manager' : 'user',
          },
          {
            issuer_id: to,
            beneficiary_id: from.id,
            type: E_TRANSACTION_TYPE.INPUT,
            amount,
            action: E_TRANSACTION_ACTION.RECEIVE_TRANSFER,
            status: E_TRANSACTION_STATUS.APPROVED,
            of: from.is_admin ? 'manager' : 'user',
          },
        ]

        await this.make_transaction(transactions, trx)
      })

      return {
        status: true,
        message: 'Amount transfer successfully',
      }
    } catch (error) {
      logger.error(error.message)
      return {
        status: false,
        message: error.message,
      }
    }
  }

  // get wallet balance
  async get_wallet(order_id: string, is_admin: boolean): Promise<Wallet | UserWallet | null> {
    const model = is_admin ? Wallet : UserWallet
    const wallet_found = await model
      .query()
      .if(!is_admin, (user_q) => {
        user_q.where('user_id', order_id)
      })
      .first()
    return wallet_found
  }

  // make transaction
  async make_transaction(
    transaction: T_TRANSACTION[],
    trx?: TransactionClientContract
  ): Promise<void> {
    await Transaction.createMany(transaction, { client: trx })
  }

  // verfify sale payment
  async verify_sale_payment(
    sale: T_SALE_PAYMENT,
    amount: number
  ): Promise<{
    status: boolean
    message: string
    data?: { sale: Sale; balance: number }
  }> {
    try {
      //A.1 Find Sale
      const sale_found = await Sale.query()
        .where('id', sale.id)
        .where('seller_id', sale.order_id)
        .where('is_paid', false)
        .first()

      if (!sale_found)
        return {
          status: false,
          message: 'Sale not found or already paid',
        }

      //A.2. Find sale transaction
      const sale_transaction_found = await Transaction.query()
        .where('item_id', sale.id)
        .where('item_type', E_TRANSACTION_ITEM_TYPE.SALE)
        .where('action', E_TRANSACTION_ACTION.SELL)
        .where('type', E_TRANSACTION_TYPE.INPUT)
        .where('status', E_TRANSACTION_STATUS.APPROVED)

      const total_paid = sale_transaction_found.reduce((acc, curr) => acc + curr.amount, 0)
      const old_balance = sale_found.total_price - total_paid
      if (amount > old_balance)
        return {
          status: false,
          message: `Amount is greater than sale balance (${old_balance})`,
        }

      return {
        status: true,
        message: 'Sale payment verified successfully',
        data: {
          sale: sale_found,
          balance: old_balance - amount,
        },
      }
    } catch (error) {
      logger.error(error.message)
      return {
        status: false,
        message: error.message,
      }
    }
  }
}

//3.
// comment line 256:
const transaction_instance = new TransactionService()
export default transaction_instance
