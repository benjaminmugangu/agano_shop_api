/* eslint-disable @typescript-eslint/naming-convention */

import NotificationService from '#services/notification.service'
import {
  T_MANAGER_PROVIDER,
  T_RESPONSE_SUPPLY_DETAILS,
  T_SUPPLY_DETAILS,
  T_SUPPLY_PAYLOAD,
  T_USER_STOCK_INPUT,
} from '#utils/types'
import { supplied_validator, user_supply_validator } from '#validators/supply'
import UserSupplyDetail from '#models/user_supply_detail'
import UserSupplyHeader from '#models/user_supply_header'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import api_response from '#utils/api_response'
import UserProduct from '#models/user_product'
// import db from '@adonisjs/lucid/services/db'
import MainStock from '#models/main_stock'
import db from '@adonisjs/lucid/services/db'

export default class UserSuppliesController {
  async index({ request, response, auth }: HttpContext) {
    try {
      const {
        page = 1,
        limit = 10,
        q = '',
        type = 'customer',
        user_id,
        status,
      } = request.only(['page', 'limit', 'q', 'type', 'user_id', 'status'])

      const validStatuses = [0, 1, -1]
      const is_admin = request.param('is_admin')

      // null means "no filter" (show all statuses), otherwise parse and validate
      const _status = status !== undefined && status !== '' && status !== null ? Number(status) : null

      if (_status !== null && !validStatuses.includes(_status)) {
        return response.badRequest(api_response().error(`Invalid status`))
      }

      const query = UserSupplyHeader.query()
        .if(q, (search_q) => {
          search_q.whereILike('label', q)
        })
        .if(_status !== null, (sq) => {
          sq.where('status', _status!)
        })

      //
      if (!is_admin) {
        query.where(type === 'customer' ? 'customer_id' : 'provider_id', auth.user!.id)
      } else {
        query
          .if(type === 'customer', (_q) => {
            _q.whereNull('customer_id')
          })
          .if(type !== 'customer', (_q) => {
            _q.where('provider_origin', 'manager')
          })
          .if(user_id, (user_filter) => {
            user_filter.where('customer_id', user_id)
          })
      }

      const supply_headers = await query
        .preload('provider')
        .preload('customer')
        .withCount('details', (q) => q.as('details_count'))
        .orderBy('created_at', 'desc')
        .paginate(page, limit)
      return response.ok(api_response().success(supply_headers))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async show({ request, response, auth }: HttpContext) {
    try {
      const is_admin = request.param('is_admin')
      const user = auth.user!
      const supply_header_find = await UserSupplyHeader.query()
        .where('id', request.param('id'))
        .preload('provider')
        .preload('customer')
        .preload('details', (q) => q.orderBy('created_at', 'asc'))
        .first()

      if (!supply_header_find)
        return response.notFound(api_response().error('No supply header found.'))

      if (
        !is_admin &&
        user.id !== supply_header_find.customerId &&
        user.id !== supply_header_find.providerId
      )
        return response.forbidden(api_response().error('Unauthorized'))

      if (is_admin) {
        await supply_header_find.load('customer')
      }

      return response.ok(api_response().success(supply_header_find))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response, auth }: HttpContext) {
    const user_id = auth.user!.id
    const is_admin = request.param('is_admin')

    const { id, header, details } = await request.validateUsing(user_supply_validator, {
      meta: {
        id: user_id,
      },
    })
    try {
      // const trx = await db.transaction()
      if (!id && !is_admin && header.provider_origin === 'manager') {
        return response.forbidden(api_response().error('Unauthorized'))
      }

      if (user_id === header?.provider_id) {
        return response.forbidden(api_response().error("You can't update your own supply"))
      }

      if (header.provider_origin === 'manager') delete header.provider_id

      // Quand l'admin crée, il doit fournir customer_id (destinataire)
      if (!id && is_admin && !header.customer_id) {
        return response.badRequest(
          api_response().error('Le destinataire (customer_id) est requis pour un approvisionnement admin.')
        )
      }

      const supply_header = id
        ? await UserSupplyHeader.updateOrCreate(
            { id },
            {
              id,
              ...header,
            }
          )
        : await UserSupplyHeader.create({
            ...header,
            customerId: !is_admin ? user_id : header.customer_id,
          })

      // details flow
      const _details = await this.format_details(supply_header.id, details)
      const rslt = await supply_header
        .related('details')
        .updateOrCreateMany(_details, ['productId', 'userSupplyHeaderId'])
      // Send notification to provider
      if (!id) {
        // New supply created
        if (supply_header.provider_origin === 'user' && supply_header.providerId) {
          await NotificationService.notify({
            user_id: supply_header.providerId,
            type: 'transfer',
            title: 'Nouveau transfert reçu',
            message: `Une demande d'approvisionnement "${supply_header.label}" vous a été envoyée.`,
            reference_id: supply_header.id,
          })
        } else if (supply_header.provider_origin === 'manager') {
          await NotificationService.notifyRole('manager', {
            type: 'supply',
            title: 'Nouvelle demande d\'approvisionnement',
            message: `Une demande d'approvisionnement "${supply_header.label}" a été soumise.`,
            reference_id: supply_header.id,
          })
        }
        // Notify customer if admin-created and customer exists
        if (is_admin && supply_header.customerId) {
          await NotificationService.notify({
            user_id: supply_header.customerId,
            type: 'supply',
            title: 'Approvisionnement créé',
            message: `Un approvisionnement "${supply_header.label}" a été créé pour vous.`,
            reference_id: supply_header.id,
          })
        }
      }
      return response.created(
        api_response().success(
          {
            header: supply_header,
            details: rslt,
          },
          'Supply header created successfully'
        )
      )
    } catch (error) {
      logger.error(error.message)
      return response
        .status(error.status || 501)
        .json(api_response().error(`Something went wrong.`))
    }
  }

  //
  private supply_payload: T_SUPPLY_PAYLOAD | undefined
  async update({ request, response, auth }: HttpContext) {
    const payload = await request.validateUsing(supplied_validator)
    try {
      const user = auth.user!
      const supply_header_find = await UserSupplyHeader.findBy({
        id: request.param('id'),
        status: 0,
      })
      if (!supply_header_find)
        return response.notFound(api_response().error('No supply header found. ici'))

      await user.load('role')
      const isManager = user.role_name === 'manager'
      const isProvider =
        supply_header_find.provider_origin === 'manager'
          ? isManager
          : user.id === supply_header_find.providerId
      const isCustomer = user.id === supply_header_find.customerId

      // Validate (status=1) → only the provider/manager
      if (payload.status === 1 && !isProvider) {
        return response.forbidden(
          api_response().error('Seul le fournisseur peut valider cet approvisionnement')
        )
      }
      // Cancel (status=-1) → provider/manager OR the requester (customer)
      if (payload.status === -1 && !isProvider && !isCustomer) {
        return response.forbidden(api_response().error('Action non autorisée'))
      }

      // Si status != 1, on met juste à jour le status du header
      if (payload.status !== 1) {
        await supply_header_find.merge({ status: payload.status }).save()
        // Notify customer about status change
        const statusLabel = payload.status === -1 ? 'annulé' : 'mis à jour'
        if (supply_header_find.customerId) {
          await NotificationService.notify({
            user_id: supply_header_find.customerId,
            type: 'status',
            title: 'Statut de transfert modifié',
            message: `Votre approvisionnement "${supply_header_find.label}" a été ${statusLabel}.`,
            reference_id: supply_header_find.id,
          })
        }
        return response.ok(
          api_response().success(null, 'Status modifié sans modification de stock')
        )
      }

      // Approvisionnement optimisé
      await supply_header_find.load('details')
      this.supply_payload = await this.supplied(supply_header_find)
      if (!this.supply_payload)
        return response.badRequest(
          api_response().error('Supply failed, check provider product stock')
        )

      await db.transaction(async (trx) => {
        await Promise.all([
          !supply_header_find.customerId
            ? MainStock.updateOrCreateMany(['productId'], this.supply_payload!.mix_input, {
                client: trx,
              })
            : UserProduct.updateOrCreateMany(
                ['productId', 'userId'],
                this.supply_payload!.mix_input,
                {
                  client: trx,
                }
              ),
          supply_header_find.provider_origin === 'manager'
            ? MainStock.updateOrCreateMany(
                ['productId'],
                this.supply_payload!.provider_inputs as T_MANAGER_PROVIDER[],
                { client: trx }
              )
            : UserProduct.updateOrCreateMany(
                ['productId', 'userId'],
                this.supply_payload!.provider_inputs as T_USER_STOCK_INPUT[],
                { client: trx }
              ),
        ])
        // Met à jour le status dans la même transaction
        await supply_header_find.useTransaction(trx).merge({ status: payload.status }).save()
      })

      // Notify customer about validation
      if (supply_header_find.customerId) {
        await NotificationService.notify({
          user_id: supply_header_find.customerId,
          type: 'status',
          title: 'Approvisionnement validé',
          message: `Votre approvisionnement "${supply_header_find.label}" a été validé avec succès.`,
          reference_id: supply_header_find.id,
        })
      }
      return response.created(api_response().success(null, 'Supply updated successfully'))
    } catch (error) {
      logger.error(error)
      return response
        .status(error.status || 501)
        .json(api_response().error(`Something went wrong.`))
    }
  }

  async format_details(
    header_id: string,
    details: T_SUPPLY_DETAILS[]
  ): Promise<T_RESPONSE_SUPPLY_DETAILS[]> {
    try {
      // get all supply details
      const supply_details = await UserSupplyDetail.query()
        .where('user_supply_header_id', header_id)
        .select(['id', 'product_id'])

      // delete all supply details
      const _products_ids = new Set(details.map((pid) => pid.product_id))
      const products_to_delete = supply_details
        .filter((pid) => !_products_ids.has(pid.productId))
        .map((item) => item.id)

      const inputs = details.map((detail) => ({
        productId: detail.product_id,
        qt: detail.qt,
      }))

      if (products_to_delete.length > 0) {
        await UserSupplyDetail.query().whereIn('id', products_to_delete).delete()
      }

      return inputs
    } catch (error) {
      logger.error(error.message)
      return []
    }
  }

  /**
   * Traite l'approvisionnement entre un fournisseur et un client
   * @param supply Informations sur l'approvisionnement
   * @returns Opérations à effectuer sur les stocks
   */
  async supplied(supply: UserSupplyHeader): Promise<T_SUPPLY_PAYLOAD | undefined> {
    try {
      // Validation des entrées
      if (!supply.details || supply.details.length === 0) {
        throw new Error('Aucun produit à approvisionner')
      }

      // Extraction des données
      const customer_products = supply.details.map((detail) => ({
        id: detail.productId,
        qt: detail.qt,
      }))

      // Détermine le modèle du client (stock principal ou utilisateur)
      const isMainStock = !supply.customerId
      const customer_model = isMainStock ? MainStock : UserProduct

      // Création d'un dictionnaire pour accès rapide aux quantités demandées
      const customerMap = new Map(customer_products.map((item) => [item.id, item.qt]))

      // Parallélisation des requêtes pour optimiser les performances
      const [provider_products, customer_stocks] = await Promise.all([
        // Vérification du stock fournisseur (lance une erreur si insuffisant)
        this.get_provider_stock(supply.provider_origin, customer_products, supply.providerId),

        // Récupération du stock actuel du client
        customer_model
          .query()
          .whereIn(
            'product_id',
            customer_products.map((item) => item.id)
          )
          .if(!isMainStock, (query) => {
            query.where('user_id', supply.customerId!)
          })
          .select(['id', 'product_id', 'qt']),
      ])

      // Création des structures pour un accès efficace
      const customerStockMap = new Map(customer_stocks.map((stock) => [stock.productId, stock]))

      // Préparation des opérations sur le stock client
      const mix_input = customer_products.map((item) => {
        const stock = customerStockMap.get(item.id)
        const baseItem = {
          productId: item.id,
          qt: (stock?.qt || 0) + item.qt,
        }

        // Ajoute le userId seulement si ce n'est pas le stock principal
        return isMainStock ? baseItem : { ...baseItem, userId: supply.customerId }
      })

      // Préparation des opérations sur le stock fournisseur
      const provider_inputs = provider_products.map((stock) => {
        const requestedQt = customerMap.get(stock.id) || 0
        const baseItem = {
          productId: stock.id,
          qt: stock.qt - requestedQt,
        }

        // Ajoute le userId seulement pour un fournisseur de type utilisateur
        return supply.provider_origin === 'user'
          ? { ...baseItem, userId: supply.providerId }
          : baseItem
      })

      // Logs conditionnels pour le débogage
      if (process.env.NODE_ENV !== 'production') {
        console.log("\n=== OPÉRATION D'APPROVISIONNEMENT ===")
        console.log(`Type de fournisseur: ${supply.provider_origin}`)
        console.log(`Stock client actuel:`)
        console.table(
          customer_stocks.map((stock) => ({
            id: stock.productId,
            qt: stock.qt,
          }))
        )
        console.log(`Produits à ajouter chez le client:`)
        console.table(mix_input)
        console.log(`Produits à retirer chez le fournisseur:`)
        console.table(provider_inputs)
        console.log('=== FIN OPÉRATION ===\n')
      }

      logger.info(`✅ Préparation de l'approvisionnement effectuée avec succès`)
      return { mix_input, provider_inputs }
    } catch (error) {
      // Gestion structurée des erreurs
      const errorMessage = error.message || 'Erreur inconnue'
      logger.error(`❌ Erreur approvisionnement: ${errorMessage}`)

      if (process.env.NODE_ENV !== 'production' && error.stack) {
        console.error("Détails de l'erreur:", error)
      }

      throw new Error(`Échec de l'approvisionnement: ${errorMessage}`)
    }
  }

  async get_provider_stock(
    type: 'manager' | 'user',
    products: { id: string; qt: number }[],
    user_id?: string
  ): Promise<{ id: string; qt: number }[]> {
    // Validation des paramètres
    if (!products || products.length === 0) {
      return []
    }

    if (type === 'user' && !user_id) {
      throw new Error('user_id is required for type "user"')
    }

    const model = type === 'manager' ? MainStock : UserProduct
    const products_ids = products.map((p) => p.id)

    // Création d'un dictionnaire pour accéder rapidement aux quantités demandées
    const requestedQtMap = new Map(products.map((p) => [p.id, p.qt]))

    // 🚀 Requête DB optimisée
    const stockItems = await model
      .query()
      .if(type === 'user', (query) => {
        query.where('user_id', user_id!)
      })
      .whereIn('product_id', products_ids)
      .select(['product_id', 'qt'])

    // Vérifier que tous les produits ont une quantité suffisante
    const insufficientProducts = stockItems.filter(
      (item) => item.qt < (requestedQtMap.get(item.productId) || 0)
    )

    // Identifier les produits absents du stock
    const stockProductIds = new Set(stockItems.map((item) => item.productId))
    const missingProducts = products.filter((p) => !stockProductIds.has(p.id))

    // Si des produits sont manquants ou insuffisants, lever une erreur
    if (insufficientProducts.length > 0 || missingProducts.length > 0) {
      const errorDetails = {
        insufficientStock: insufficientProducts.map((item) => ({
          id: item.productId,
          availableQt: item.qt,
          requestedQt: requestedQtMap.get(item.productId) || 0,
        })),
        missingProducts: missingProducts.map((p) => ({ id: p.id, requestedQt: p.qt })),
      }

      if (process.env.NODE_ENV !== 'production') {
        console.error('Stock insuffisant pour certains produits:', errorDetails)
      }

      throw new Error(
        `Quantité insuffisante en stock pour ${insufficientProducts.length + missingProducts.length} produit(s).`
      )
    }
    // if (process.env.NODE_ENV !== 'production') {
    //   console.log(`+------- A retirer chez le fournisseur --------+-`)
    //   console.table(
    //     stockItems.map((item) => ({
    //       id: item.productId,
    //       qt: item.qt,
    //       requested: requestedQtMap.get(item.productId) || 0,
    //     }))
    //   )
    // }

    // ✅ Formatage du résultat
    return stockItems.map((item) => ({
      id: item.productId,
      qt: item.qt,
    }))
  }
}
