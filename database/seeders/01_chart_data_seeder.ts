/* eslint-disable @typescript-eslint/naming-convention */
/**
 * 01_chart_data_seeder
 * Génère 30 jours de ventes (manager) réparties sur les 30 derniers jours
 * pour alimenter le graphique "Ventes par jour" du dashboard.
 *
 * Utilise des rawQuery UPDATE après chaque insertion pour corriger created_at,
 * car Lucid ORM force autoCreate: true sur les timestamps.
 */
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Role from '#models/role'
import User from '#models/user'
import Product from '#models/product'
import Sale from '#models/sale'
import SaleDetail from '#models/sale_detail'
import TransactionService from '#services/transaction.service'
import logger from '@adonisjs/core/services/logger'

export default class ChartDataSeeder extends BaseSeeder {
  async run() {
    // ── 1. Get manager + products ────────────────────────────────
    const managerRole = await Role.findByOrFail('name', 'manager')
    const manager = await User.query().where('role_id', managerRole.id).firstOrFail()
    const products = await Product.query().limit(8)

    if (products.length === 0) {
      logger.warn('[ChartSeed] No products found — run 00_demo_use_cases_seeder first')
      return
    }

    const customers = [
      { name: 'Client Dupont',  phone: '+243111111111', address: 'Gombe' },
      { name: 'Client Kimani',  phone: '+243111111112', address: 'Ngaliema' },
      { name: 'Client Muteba',  phone: '+243111111113', address: 'Limete' },
      { name: 'Client Safi',    phone: '+243111111114', address: 'Barumbu' },
      { name: 'Client Lukusa',  phone: '+243111111115', address: 'Kintambo' },
      { name: 'Client Mbuyi',   phone: '+243111111116', address: 'Kalamu' },
    ]

    // ── 2. Generate one sale per entry across 30 days ─────────────
    // Daily pattern: 1–4 sales with varying amounts per day
    const dailyPlan: Array<{ daysAgo: number; salesCount: number }> = []

    for (let d = 30; d >= 0; d--) {
      // Simulate realistic trading pattern: busier mid-week, quiet weekends
      const targetDate = DateTime.now().minus({ days: d })
      const weekday = targetDate.weekday // 1=Mon … 7=Sun
      let count = weekday <= 5 ? 2 + (d % 3) : 1 // 2-4 on weekdays, 1 on weekends
      dailyPlan.push({ daysAgo: d, salesCount: count })
    }

    let created = 0
    let skipped = 0

    for (const { daysAgo, salesCount } of dailyPlan) {
      const targetDate = DateTime.now().minus({ days: daysAgo }).startOf('day').plus({ hours: 9 })

      for (let i = 0; i < salesCount; i++) {
        const saleTime = targetDate.plus({ hours: i * 2 }) // spread throughout the day
        const comment = `seed:chart:${targetDate.toISODate()}:${i}`

        // Skip if already seeded
        const existing = await Sale.query().where('comment', comment).first()
        if (existing) { skipped++; continue }

        // Pick 1-3 random products for this sale
        const saleProducts = products.slice(i % products.length, (i % products.length) + 2)
        if (saleProducts.length === 0) continue

        const customer = customers[i % customers.length]

        // Create sale
        const sale = await Sale.create({
          userId: manager.id,
          type_seller: 'manager',
          type_sale: 0,
          customer_info: customer,
          comment,
          discount: 0,
          guarantee: 7,
          total_price: 0,
          total_products: 0,
          balance: 0,
          is_paid: false,
          date_of_issue: saleTime.toJSDate(),
          status: 0,
        })

        // Sale details
        const details = saleProducts.map((p, idx) => ({
          saleId: sale.id,
          productId: p.id,
          qt: 1 + (idx % 3),
          price: p.max_price ?? 10,
          discount: 0,
        }))

        await SaleDetail.createMany(details)

        const total = details.reduce((acc, d) => acc + d.price * d.qt, 0)
        // Alternate: 70% paid, 30% partial
        const isPaid = (created + i) % 3 !== 0
        const paid = isPaid ? total : Math.round(total * 0.6)
        const balance = total - paid

        sale.merge({ total_price: total, total_products: details.length, balance, is_paid: balance === 0 })
        await sale.save()

        // Create transaction via service
        await TransactionService.sale_payment_transaction(sale, paid, balance, true)

        // ── Patch created_at on sale + transaction to target date ──
        const sqlDate = saleTime.toFormat("yyyy-MM-dd HH:mm:ss")

        await db.rawQuery('UPDATE sales SET created_at = ?, updated_at = ? WHERE id = ?', [
          sqlDate, sqlDate, sale.id,
        ])

        await db.rawQuery(
          `UPDATE transactions SET created_at = ?, updated_at = ? WHERE item_id = ? AND action = 'sell'`,
          [sqlDate, sqlDate, sale.id]
        )

        created++
      }
    }

    logger.info(`[ChartSeed] Done — ${created} sales created, ${skipped} skipped`)
  }
}
