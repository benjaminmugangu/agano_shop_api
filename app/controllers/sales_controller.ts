/* eslint-disable @typescript-eslint/naming-convention */
import {
  E_SALE_STATUS,
  E_TRANSACTION_ACTION,
  E_TRANSACTION_ITEM_TYPE,
  E_TRANSACTION_STATUS,
  E_TRANSACTION_TYPE,
} from '#utils/enums'
import {
  T_PROCESS_RESULT,
  T_SALE_DETAILS,
  T_SALE_DETAILS_INPUT,
  T_TRANSACTION,
  T_VERIFY_PRODUCT_STOCK,
} from '#utils/types'
import { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { sale_pay_validator, sale_validator } from '#validators/sale'
import TransactionService from '#services/transaction.service'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import api_response from '#utils/api_response'
import UserProduct from '#models/user_product'
import Transaction from '#models/transaction'
import SaleDetail from '#models/sale_detail'
import db from '@adonisjs/lucid/services/db'
import MainStock from '#models/main_stock'
import { DateTime } from 'luxon'
import Sale from '#models/sale'

export default class SalesController {
  async index({ request, response, auth }: HttpContext) {
    try {
      const is_admin = request.param('is_admin')
      const auth_user = auth.use('api').user!

      const {
        page = 1,
        limit = 10,
        q = '',
        user_id,
      } = request.only(['page', 'limit', 'q', 'user_id'])
      const query = Sale.query().if(q, (search_q) => {
        search_q.whereILike('invoice_id', q)
      })

      if (is_admin) {
        query.where('type_seller', 'manager').if(user_id, (user_filter) => {
          user_filter.where('seller_id', user_id)
        })
      } else query.where('type_seller', 'user').where('seller_id', auth_user.id)

      const sales = await query
        .withCount('details')
        .as('product_count')
        .preload('seller')
        .orderBy('created_at', 'desc')
        .paginate(page, limit)
      return response.ok(api_response().success(sales))
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error(`Something went wrong`))
    }
  }

  async show({ request, response, auth }: HttpContext) {
    try {
      const auth_user = auth.use('api').user!
      const is_admin = request.param('is_admin')

      const sale_find = await Sale.query()
        .where('id', request.param('id'))
        .preload('details')
        .preload('seller')
        .first()
      if (!sale_find) return response.notFound(api_response().error('No sale found'))

      if (!is_admin && sale_find.userId !== auth_user.id)
        return response.forbidden(api_response().error('You are not authorized to view this sale.'))

      // get all transactions of sale
      const transactions = await Transaction.query()
        .select('id', 'amount', 'comment', 'created_at')
        .where('item_id', sale_find.id)
        .where('item_type', E_TRANSACTION_ITEM_TYPE.SALE)
        .where('action', E_TRANSACTION_ACTION.SELL)
        .where('type', E_TRANSACTION_TYPE.INPUT)
        .where('status', E_TRANSACTION_STATUS.APPROVED)

      //
      return response.ok(
        api_response().success({
          sale: sale_find,
          payments: transactions,
        })
      )
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error(`Something went wrong`))
    }
  }

  //
  async products_proposal({ request, response, auth }: HttpContext) {
    try {
      const auth_user = auth.use('api').user!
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

      const model = request.param('is_admin') ? MainStock : UserProduct
      const query = model
        .query()
        .if(!request.param('is_admin'), (_query) => {
          _query.where('user_id', auth_user.id)
        })
        .if(products_ids.length, (_query) => {
          _query.whereNotIn('product_id', products_ids)
        })
        .if(q, (search_q) => {
          search_q.whereHas('product', (product_q) => {
            product_q.whereILike('designation', `%${q}%`).orderBy('designation', 'asc')
          })
        })
        .preload('product', (product_q) => {
          product_q.select('id', 'designation', 'min_price', 'max_price', 'sub_category_id')
        })

      const main_products = await query.paginate(page, limit)
      return response.ok(api_response().success(main_products))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  // Store sale
  balance_image: number = 0
  async store({ request, response, auth }: HttpContext) {
    const authUser = auth.use('api').user!
    const isAdmin = !!request.param('is_admin')
    // this.do_restourn_balance = false

    try {
      // 1. Validation et extraction de l'input
      const { id, header, details } = await this.validateRequest(request, authUser.id, isAdmin)

      header.date_of_issue = this.convert_date(header.date_of_issue)
      // 2. Si update, récupérer la vente existante et effectuer les vérifications d'autorisation et de date
      const existingSale = id ? await this.fetchExistingSale(id, authUser.id) : null

      // 3. Transaction principale
      const result = await db.transaction(async (trx) => {
        // 3.1. Créer ou mettre à jour l'en-tête de vente
        const saleHeader = await this.createOrUpdateSaleHeader(
          existingSale,
          header,
          authUser.id,
          isAdmin,
          trx
        )

        // 3.2. Formater les détails reçus en y ajoutant saleId
        const formattedDetails = await this.format_details(saleHeader.id, details)

        // 3.3. Si on est en update, réinitialiser stock et portefeuille
        if (existingSale) {
          const process_result = await this.handle_update_scenario(
            existingSale,
            saleHeader,
            formattedDetails,
            authUser.id,
            isAdmin
          )
          if (!process_result.status) {
            throw new Error(process_result.message)
          }

          // this.do_restourn_balance = (process_result.total_paid || 0) > 0
          this.balance_image = process_result.total_paid || 0
        }

        // 3.4. Vérifier la disponibilité du stock pour la vente (neutre update ou création)
        const stockCheck = await this.verify_stock(isAdmin, formattedDetails, authUser.id)
        if (!stockCheck?.data?.length) {
          throw new Error('Insufficient stock for one or more products')
        }
        const detailsInput = stockCheck.data.map((item) => item)

        // 3.5. Créer ou mettre à jour les détails de vente
        const saleDetails = await saleHeader
          .related('details')
          .updateOrCreateMany(detailsInput, ['productId'], { client: trx })

        // 3.6. Mettre à jour le stock selon les détails finaux
        const stockUpdated = await this.update_stock(
          isAdmin,
          detailsInput,
          trx,
          authUser.id,
          'remove'
        )
        if (!stockUpdated) {
          throw new Error(`Failed to update stock for sale #${saleHeader.id}`)
        }

        // 3.7. Calcul du total final et mise à jour de l'en-tête
        const totalPrice = this.get_total_price(detailsInput, saleHeader.discount)
        saleHeader.merge({
          total_price: totalPrice,
          total_products: detailsInput.length,
          balance: totalPrice - (this.balance_image || 0),
          is_paid: totalPrice - (this.balance_image || 0) === 0,
        })

        await saleHeader.useTransaction(trx).save()
        if (this.balance_image > 0) {
          await db.transaction(async (trx_perso) => {
            await TransactionService.init_wallet(
              { id: authUser.id, is_admin: isAdmin },
              this.balance_image,
              'add',
              {
                issuer_id: authUser.id,
                type: E_TRANSACTION_TYPE.INPUT,
                action: E_TRANSACTION_ACTION.RESTORED_BALANCE,
                status: E_TRANSACTION_STATUS.APPROVED,
                amount: this.balance_image,
                comment: `Restoration de la balance (${this.balance_image} USD) pour la vente #${saleHeader.invoice_id} | apres  modification.`,
                item_type: E_TRANSACTION_ITEM_TYPE.SALE,
                item_id: saleHeader.id,
                of: isAdmin ? 'manager' : 'user',
              },
              trx_perso
            )
          })
        }
        return { header: saleHeader, details: saleDetails }
      })

      // 4. Réponse réussie
      return response.created(api_response().success(result))
    } catch (error: any) {
      // 5. Gestion d'erreurs améliorée
      logger.error(error)

      const msg = error.message || 'Something went wrong'
      if (
        msg.includes('Failed to update stock quantities') ||
        msg.includes('Insufficient stock') ||
        msg.includes('Failed to update stock')
      ) {
        return response.badRequest(api_response().error(`Sale failed: ${msg}`))
      }
      if (error.messages) {
        // Erreurs de validation
        return response.badRequest(
          api_response().error(`Validation error: ${JSON.stringify(error.messages)}`)
        )
      }
      return response.status(error.status || 500).json(api_response().error(msg))
    }
  }

  async pay({ request, response, auth }: HttpContext) {
    const is_admin = request.param('is_admin')
    const user_auth = auth.user!

    const payload = await request.validateUsing(sale_pay_validator, {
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

  async destroy({ request, response, auth }: HttpContext) {
    try {
      const authUser = auth.use('api').user!
      const isAdmin = !!request.param('is_admin')

      //
      const saleId = request.param('id')
      const sale = await Sale.query()
        .where('id', saleId)
        .whereNot('status', E_SALE_STATUS.CANCELLED)
        .first()

      //a.
      if (!sale) {
        return response.notFound(api_response().error('No sale found'))
      }

      //b.
      if (sale.userId !== authUser.id) {
        return response.forbidden(
          api_response().error('You are not authorized to cancel this sale')
        )
      }

      //B
      //1. Get total paid
      const sale_transactions = await Transaction.query()
        .where('item_id', sale.id)
        .where('item_type', E_TRANSACTION_ITEM_TYPE.SALE)
        .where('action', E_TRANSACTION_ACTION.SELL)
        .where('type', E_TRANSACTION_TYPE.INPUT)
        .where('status', E_TRANSACTION_STATUS.APPROVED)
      const total_paid = sale_transactions.reduce((acc, curr) => acc + curr.amount, 0)

      //2.
      await db.transaction(async (trx) => {
        await sale.useTransaction(trx).load('details')
        //1. Init protuct qt
        await this.update_stock(isAdmin, sale.details, trx, authUser.id, 'add')
        await sale
          .merge({
            status: E_SALE_STATUS.CANCELLED,
            balance: sale.total_price, // reset so amount_paid (computed: total_price - balance) = 0
            is_paid: false,
          })
          .useTransaction(trx)
          .save()

        //2. Refund sale amount
        if (total_paid > 0) {
          await this.refund_sale_amount(sale, total_paid, authUser.id, isAdmin, trx)
        }
      })

      return response.ok(
        api_response().success(
          null,
          'Sale cancelled successfully, Remise de ' + total_paid + ' USD'
        )
      )
    } catch (error) {
      logger.error(error)
      return response.status(error.status || 500).json(api_response().error('Something went wrong'))
    }
  }

  private async refund_sale_amount(
    sale: Sale,
    amount: number,
    userId: string,
    isAdmin: boolean,
    trx: TransactionClientContract
  ): Promise<void> {
    // On construit le payload de transaction
    const payload: T_TRANSACTION = {
      issuer_id: userId,
      type: E_TRANSACTION_TYPE.OUTPUT,
      action: E_TRANSACTION_ACTION.DISCOUNT_BALANCE,
      status: E_TRANSACTION_STATUS.APPROVED,
      amount,
      comment: `Annulation de la vente #${sale.invoice_id} | Remise de ${amount} USD`,
      item_type: E_TRANSACTION_ITEM_TYPE.SALE,
      item_id: sale.id,
      of: isAdmin ? 'manager' : 'user',
    }

    // On attend bien l’await ici
    await TransactionService.init_wallet(
      { id: userId, is_admin: isAdmin },
      amount,
      'remove',
      payload,
      trx
    )
  }

  /**
   * Valide la requête et ajoute les méta selon l'utilisateur et son rôle.
   */
  private async validateRequest(request: HttpContext['request'], userId: string, isAdmin: boolean) {
    const meta = {
      oder_id: userId,
      role: isAdmin ? 'manager' : 'user',
    }
    // saleValidator doit extraire id, header, details
    return await request.validateUsing(sale_validator, { meta })
  }

  /**
   * Récupère la vente existante et vérifie autorisation & date de garantie.
   * Lance une exception si non trouvée, non autorisée ou garantie expirée.
   */
  private async fetchExistingSale(saleId: string, userId: string) {
    const sale = await Sale.query().where('id', saleId).first()
    if (!sale || sale.is_paid) {
      const err = new Error('No sale found')
      ;(err as any).status = 404
      throw err
    }
    if (sale.guarantee_at < DateTime.now()) {
      const err = new Error('Impossible to update this sale')
      ;(err as any).status = 400
      throw err
    }
    if (sale.userId !== userId) {
      const err = new Error('You are not authorized to update this sale.')
      ;(err as any).status = 403
      throw err
    }
    return sale
  }

  /**
   * Crée ou met à jour l'en-tête de vente selon l'existence.
   */
  private async createOrUpdateSaleHeader(
    existingSale: Sale | null,
    headerPayload: any,
    userId: string,
    isAdmin: boolean,
    trx: TransactionClientContract
  ) {
    if (existingSale) {
      existingSale.merge(headerPayload)
      return await existingSale.useTransaction(trx).save()
    } else {
      const toCreate = {
        ...headerPayload,
        type_seller: isAdmin ? 'manager' : 'user',
        userId,
      }
      return await Sale.create(toCreate, { client: trx })
    }
  }

  /**
   * Réinitialise le stock et le portefeuille pour une mise à jour.
   * - restaure les quantités en stock précédentes
   * - vérifie de nouveau le stock pour la nouvelle commande
   * - ajuste le portefeuille si nécessaire
   */
  private async handle_update_scenario(
    oldSale: Sale,
    newHeader: Sale,
    formattedDetails: any[],
    userId: string,
    isAdmin: boolean
  ): Promise<T_PROCESS_RESULT> {
    // On utilise une sous-transaction pour la réinitialisation (rollback isolé si échec)
    const process_result: T_PROCESS_RESULT = await db.transaction(async (innerTrx) => {
      // 1. Restaure les quantités d'origine en stock
      const { status } = await this.update_stock_to_old_qt(isAdmin, oldSale, innerTrx)
      if (!status) {
        return {
          total_paid: -1,
          status: false,
          message: `Failed to update stock quantities for sale #${newHeader.id}`,
        }
      }

      // 2. Calcul du total déjà payé pour l'ancienne vente
      const saleTransactions = await Transaction.query()
        .where('item_id', newHeader.id)
        .where('item_type', E_TRANSACTION_ITEM_TYPE.SALE)
        .where('action', E_TRANSACTION_ACTION.SELL)
        .where('type', E_TRANSACTION_TYPE.INPUT)
        .where('status', E_TRANSACTION_STATUS.APPROVED)

      const totalPaid = saleTransactions.reduce((acc, curr) => acc + curr.amount, 0)

      // 3. Vérifier disponibilité du stock pour les nouveaux détails
      const stockCheck = await this.verify_stock(isAdmin, formattedDetails, userId)
      if (!stockCheck?.data?.length) {
        return {
          total_paid: -1,
          status: false,
          message: 'Insufficient stock for one or more products',
        }
      }
      const detailsInput = stockCheck.data.map((item) => item)

      // 4. Calcul du nouveau total de la vente
      const newTotalPrice = this.get_total_price(detailsInput, newHeader.discount)
      if (totalPaid > newTotalPrice) {
        return {
          total_paid: -1,
          status: false,
          message: `Impossible de modifier la vente #${newHeader.invoice_id}, le montant payé (${totalPaid}) est supérieur au nouveau montant total (${newTotalPrice})`,
        }
      }

      // 5. Ajuster le portefeuille de l'utilisateur (remboursement partiel si nécessaire)
      if (totalPaid > 0) {
        await TransactionService.init_wallet(
          { id: userId, is_admin: isAdmin },
          totalPaid,
          'remove',
          {
            issuer_id: userId,
            type: E_TRANSACTION_TYPE.OUTPUT,
            action: E_TRANSACTION_ACTION.DISCOUNT_BALANCE,
            status: E_TRANSACTION_STATUS.APPROVED,
            amount: totalPaid,
            comment: `Remise de ${totalPaid} USD pour la vente #${newHeader.invoice_id} | lors de la modification de la vente`,
            item_type: E_TRANSACTION_ITEM_TYPE.SALE,
            item_id: newHeader.id,
            of: isAdmin ? 'manager' : 'user',
          },
          innerTrx
        )
      }

      return { total_paid: totalPaid, status: true, message: 'Sale updated successfully' }
    })
    return process_result
  }

  // Functions

  //1. format details
  async format_details(header_id: string, details: T_SALE_DETAILS[]): Promise<T_SALE_DETAILS[]> {
    try {
      const existingProductIds = new Set(
        await SaleDetail.query()
          .where('sale_id', header_id)
          .select('product_id')
          .then((rows) => rows.map((r) => r.productId))
      )

      const incomingProductIds = new Set(details.map((d) => d.product_id))

      // Identifie les produits à supprimer
      const productsToDelete = Array.from(existingProductIds).filter(
        (id) => !incomingProductIds.has(id)
      )

      if (productsToDelete.length > 0) {
        await SaleDetail.query()
          .where('sale_id', header_id)
          .whereIn('product_id', productsToDelete)
          .delete()
      }

      return details.map((d) => ({
        product_id: d.product_id,
        qt: d.qt,
        discount: d.discount || 0,
        price: d.price,
      }))
    } catch (error) {
      logger.error(error.message)
      return []
    }
  }

  //2. verify qt of product stock
  async verify_stock(
    is_manager: boolean,
    products: T_SALE_DETAILS[],
    order_id: string
  ): Promise<T_VERIFY_PRODUCT_STOCK> {
    try {
      const model = is_manager ? MainStock : UserProduct
      const productQtMap = new Map<string, number>()

      // ✅
      for (const { product_id, qt } of products) {
        // const qt_requested = productQtMap.get(product_id) || 0
        productQtMap.set(product_id, qt)
      }

      const productIds = [...productQtMap.keys()]

      const stocks = await model
        .query()
        .whereIn('product_id', productIds)
        .if(!is_manager, (query) => {
          query.where('userId', order_id!)
        })
        .select(['product_id', 'qt'])
        .preload('product')

      const validStocks: T_SALE_DETAILS_INPUT[] = []
      for (const stock of stocks) {
        const qt_requested = productQtMap.get(stock.productId)
        if (qt_requested !== undefined && stock.qt >= qt_requested) {
          validStocks.push({
            productId: stock.productId,
            qt: qt_requested,
            price: products.find((p) => p.product_id === stock.productId)?.price || 0,
            discount: products.find((p) => p.product_id === stock.productId)?.discount || 0,
          })
        } else {
          return {
            status: false,
            data: null,
            message: `stock insufficient pour le produit '${stock.product?.designation}' (${stock.qt} < ${qt_requested})`,
          }
        }
      }

      return {
        status: true,
        data: validStocks,
        message: 'Stock verification successful',
      }
    } catch (error) {
      logger.error(error.message)
      return {
        status: false,
        data: null,
        message: error.message,
      }
    }
  }

  //3. update stock
  async update_stock(
    is_manager: boolean,
    products: T_SALE_DETAILS_INPUT[],
    trx: TransactionClientContract,
    order_id: string,
    operation: 'add' | 'remove'
  ): Promise<boolean> {
    try {
      const model = is_manager ? MainStock : UserProduct
      const productMap = new Map(products.map((p) => [p.productId, p.qt]))

      const stocks = await model
        .query()
        .if(!is_manager, (query) => {
          query.where('user_id', order_id!)
        })
        .whereIn('product_id', Array.from(productMap.keys()))

      //
      const updates = stocks.map((stock) => {
        const sale_product_qt = productMap.get(stock.productId) || 0
        return {
          productId: stock.productId,
          qt: operation === 'add' ? stock.qt + sale_product_qt : stock.qt - sale_product_qt,
          ...(!is_manager ? { userId: order_id } : {}),
        }
      })

      if (updates.length > 0) {
        const fields = is_manager ? ['productId'] : ['productId', 'userId']
        await model.updateOrCreateMany(fields as any, updates, { client: trx })
        return true
      }

      return false
    } catch (error) {
      logger.error(error.message)
      return false
    }
  }

  //4. update stock to old qt on update
  async update_stock_to_old_qt(
    is_manager: boolean,
    sale_header: Sale,
    trx: TransactionClientContract
  ): Promise<{ status: boolean; old_details: SaleDetail[] }> {
    // const trx = await db.transaction()
    try {
      const model = is_manager ? MainStock : UserProduct

      //
      const sale_details = await SaleDetail.query().where('sale_id', sale_header.id)
      const product_map = new Map(sale_details.map((p) => [p.productId, p.qt]))

      const stocks = await model
        .query()
        .whereIn('product_id', Array.from(product_map.keys()))
        .if(!is_manager, (user_q) => {
          user_q.where('user_id', sale_header.userId)
        })

      //
      const updates = stocks.map((stock) => {
        const qtToSubtract = product_map.get(stock.productId) || 0
        return {
          productId: stock.productId,
          qt: stock.qt + qtToSubtract,
          ...(!is_manager ? { userId: sale_header.userId } : {}),
        }
      })

      if (updates.length > 0) {
        const fields = is_manager ? ['productId'] : ['productId', 'userId']
        await model.updateOrCreateMany(fields as any, updates, { client: trx })
      }
      return { status: true, old_details: sale_details }
    } catch (error) {
      logger.error(error.message)
      await trx.rollback()
      return { status: false, old_details: [] }
    }
  }

  //5. Init wallet
  get_total_price(details: T_SALE_DETAILS_INPUT[], general_discount: number) {
    // Si remise générale, on ignore les remises individuelles
    const adjustedDetails =
      general_discount > 0 ? details.map((d) => ({ ...d, discount: 0 })) : details

    let sub_total = 0
    for (const detail of adjustedDetails) {
      sub_total += this.get_total_price_with_discount(detail)
    }

    const total =
      general_discount > 0 ? sub_total - (sub_total * general_discount) / 100 : sub_total

    // total after discount
    return total
  }

  //6. get total price with her discount
  get_total_price_with_discount(detail: T_SALE_DETAILS_INPUT): number {
    const sub_total = detail.price * detail.qt
    return detail.discount ? sub_total - (sub_total * detail.discount) / 100 : sub_total
  }

  // convert date string to date
  convert_date(date?: string, format?: string) {
    if (!date) return DateTime.now().toJSDate()

    // Try to parse with the provided format first
    if (format) {
      const parsed = DateTime.fromFormat(date, format)
      if (parsed.isValid) return parsed.toJSDate()
    }

    // Try common formats if no format provided
    const commonFormats = ['dd-MM-yyyy', 'yyyy-MM-dd', 'MM/dd/yyyy', 'dd/MM/yyyy']
    for (const fmt of commonFormats) {
      const parsed = DateTime.fromFormat(date, fmt)
      if (parsed.isValid) return parsed.toJSDate()
    }

    // Try to parse using Luxon's built-in parsing
    const parsed = DateTime.fromISO(date)
    if (parsed.isValid) return parsed.toJSDate()

    // If all else fails, throw an error
    throw new Error(`Invalid date format: ${date}`)
  }
}
