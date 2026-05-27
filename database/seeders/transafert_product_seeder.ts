/* eslint-disable @typescript-eslint/naming-convention */
import MainStock from '#models/main_stock'
import Product from '#models/product'
import logger from '@adonisjs/core/services/logger'
import { BaseSeeder } from '@adonisjs/lucid/seeders'

export default class extends BaseSeeder {
  public async run() {
    // Get all products IDs
    const products = await Product.query().select('id')
    const product_ids = products.map((p) => p.id)

    // Get existing stock products
    const existingStockProducts = await MainStock.query()
      .whereIn('product_id', product_ids)
      .select('product_id')

    const existingIds = new Set(existingStockProducts.map((s) => s.productId))

    // Filter products that don't have a stock
    const missing_products = product_ids.filter((id) => !existingIds.has(id))
    if (missing_products.length === 0) {
      logger.info('✅ All products already have a main stock.')
      return
    }

    // Create missing stocks with qt: 0
    const newStocks = missing_products.map((id) => ({
      productId: id,
      qt: 0,
    }))

    await MainStock.createMany(newStocks)

    logger.info(`✅ ${newStocks.length} stocks added.`)
  }
}
