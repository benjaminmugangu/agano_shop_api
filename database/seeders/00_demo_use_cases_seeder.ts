/* eslint-disable @typescript-eslint/naming-convention */
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import Role from '#models/role'
import User from '#models/user'
import Wallet from '#models/wallet'
import UserWallet from '#models/user_wallet'
import Category from '#models/category'
import SubCategory from '#models/sub_category'
import Product from '#models/product'
import MainStock from '#models/main_stock'
import UserProduct from '#models/user_product'
import SupplyHeader from '#models/supply_header'
import SupplyDetail from '#models/supply_detail'
import UserSupplyHeader from '#models/user_supply_header'
import UserSupplyDetail from '#models/user_supply_detail'
import Sale from '#models/sale'
import SaleDetail from '#models/sale_detail'
import Transaction from '#models/transaction'
import TransactionService from '#services/transaction.service'
import Incrementor from '#models/incrementor'
import { E_TRANSACTION_ACTION, E_TRANSACTION_STATUS, E_TRANSACTION_TYPE } from '#utils/enums'

// ─── Helpers ─────────────────────────────────────────────────────────────────
function daysAgo(n: number): Date {
  return DateTime.now().minus({ days: n }).toJSDate()
}

// ─── Catalog definition ───────────────────────────────────────────────────────
const CATALOG = [
  {
    designation: 'Électronique',
    description: 'Matériel et équipements électroniques',
    subs: [
      {
        designation: 'Téléphones',
        description: 'Smartphones et téléphones mobiles',
        products: [
          { designation: 'Smartphone Pro 128GB', description: 'Téléphone haut de gamme 128GB', characteristics: [{ brand: 'TechBrand', storage: '128GB', color: 'Noir' }], min_price: 180, max_price: 260 },
          { designation: 'Smartphone Lite 64GB', description: 'Téléphone entrée de gamme 64GB', characteristics: [{ brand: 'TechBrand', storage: '64GB', color: 'Blanc' }], min_price: 90, max_price: 140 },
          { designation: 'Smartphone Ultra 256GB', description: 'Téléphone premium 256GB', characteristics: [{ brand: 'EliteMobile', storage: '256GB', color: 'Gris' }], min_price: 320, max_price: 500 },
        ],
      },
      {
        designation: 'Accessoires',
        description: 'Accessoires pour appareils électroniques',
        products: [
          { designation: 'Chargeur USB-C 20W', description: 'Chargeur rapide USB-C', characteristics: [{ power: '20W', color: 'Blanc' }], min_price: 8, max_price: 18 },
          { designation: 'Écouteurs Bluetooth', description: 'Écouteurs sans fil', characteristics: [{ type: 'TWS', battery: '24h' }], min_price: 15, max_price: 35 },
          { designation: 'Coque Protection', description: 'Coque rigide antichoc', characteristics: [{ material: 'TPU', color: 'Transparent' }], min_price: 3, max_price: 8 },
          { designation: 'Câble USB-C 1m', description: 'Câble de charge et données', characteristics: [{ length: '1m', type: 'USB-C' }], min_price: 2, max_price: 6 },
        ],
      },
      {
        designation: 'Ordinateurs',
        description: 'PC portables et accessoires',
        products: [
          { designation: 'Laptop 15" 8GB/256GB', description: 'Ordinateur portable slim', characteristics: [{ ram: '8GB', ssd: '256GB', display: '15"' }], min_price: 420, max_price: 650 },
          { designation: 'Souris sans fil', description: 'Souris optique sans fil', characteristics: [{ dpi: '1600', battery: 'AA' }], min_price: 7, max_price: 20 },
          { designation: 'Clavier USB', description: 'Clavier filaire USB', characteristics: [{ layout: 'AZERTY', backlit: false }], min_price: 8, max_price: 22 },
        ],
      },
    ],
  },
  {
    designation: 'Maison & Cuisine',
    description: 'Ustensiles et équipements pour la maison',
    subs: [
      {
        designation: 'Cuisine',
        description: 'Matériel de cuisine',
        products: [
          { designation: 'Casserole Inox 24cm', description: 'Casserole antiadhésive inox', characteristics: [{ material: 'Inox', diameter: '24cm' }], min_price: 12, max_price: 28 },
          { designation: 'Poêle Téflon 26cm', description: 'Poêle antiadhésive', characteristics: [{ material: 'Téflon', diameter: '26cm' }], min_price: 10, max_price: 22 },
          { designation: 'Couteau Chef 20cm', description: 'Couteau professionnel', characteristics: [{ material: 'Inox', length: '20cm' }], min_price: 6, max_price: 18 },
          { designation: 'Planche à découper', description: 'Planche bambou', characteristics: [{ material: 'Bambou', size: '40x25cm' }], min_price: 5, max_price: 12 },
        ],
      },
      {
        designation: 'Rangement',
        description: 'Solutions de rangement',
        products: [
          { designation: 'Boîte hermétique 1L', description: 'Boîte de conservation', characteristics: [{ volume: '1L', material: 'Plastique' }], min_price: 2, max_price: 5 },
          { designation: 'Panier tressé', description: 'Panier de rangement', characteristics: [{ material: 'Rotin', size: 'Medium' }], min_price: 7, max_price: 18 },
        ],
      },
    ],
  },
  {
    designation: 'Alimentation',
    description: 'Produits alimentaires et boissons',
    subs: [
      {
        designation: 'Boissons',
        description: 'Boissons diverses',
        products: [
          { designation: 'Eau minérale 0.5L', description: 'Eau plate en bouteille', characteristics: [{ volume: '0.5L', type: 'plate' }], min_price: 0.3, max_price: 0.8 },
          { designation: 'Jus d\'orange 1L', description: 'Jus de fruits naturel', characteristics: [{ flavor: 'Orange', volume: '1L' }], min_price: 1.2, max_price: 2.5 },
          { designation: 'Cola 1.5L', description: 'Boisson gazeuse', characteristics: [{ volume: '1.5L', type: 'gazeux' }], min_price: 0.8, max_price: 1.8 },
        ],
      },
      {
        designation: 'Épicerie',
        description: 'Produits secs et conserves',
        products: [
          { designation: 'Riz parfumé 5kg', description: 'Riz jasmin 5kg', characteristics: [{ weight: '5kg', type: 'Jasmin' }], min_price: 5, max_price: 10 },
          { designation: 'Huile végétale 1L', description: 'Huile de tournesol', characteristics: [{ volume: '1L', type: 'Tournesol' }], min_price: 2, max_price: 4 },
          { designation: 'Farine de blé 2kg', description: 'Farine T55', characteristics: [{ weight: '2kg', type: 'T55' }], min_price: 1.5, max_price: 3 },
          { designation: 'Sucre blanc 1kg', description: 'Sucre cristallisé', characteristics: [{ weight: '1kg', type: 'cristal' }], min_price: 0.9, max_price: 1.8 },
        ],
      },
    ],
  },
  {
    designation: 'Hygiène & Santé',
    description: 'Produits d\'hygiène et soins',
    subs: [
      {
        designation: 'Hygiène corporelle',
        description: 'Savons, shampooings et soins',
        products: [
          { designation: 'Savon antibactérien', description: 'Savon liquide antibactérien 500ml', characteristics: [{ volume: '500ml', type: 'Antibactérien' }], min_price: 2, max_price: 5 },
          { designation: 'Shampoing Doux 300ml', description: 'Shampoing pour cheveux normaux', characteristics: [{ volume: '300ml', type: 'Doux' }], min_price: 2.5, max_price: 6 },
          { designation: 'Masque chirurgical x50', description: 'Boîte de 50 masques', characteristics: [{ quantity: 50, type: '3 plis' }], min_price: 3, max_price: 8 },
        ],
      },
    ],
  },
]

// ─── Seeder ───────────────────────────────────────────────────────────────────
export default class DemoUseCasesSeeder extends BaseSeeder {
  async run() {
    // ── 0. Incrementor (invoice counter) ───────────────────────────────────
    await Incrementor.firstOrCreate({ type: 0 }, { type: 0, value: 1000 })

    // ── 1. Roles ──────────────────────────────────────────────────────────
    const managerRole = await Role.firstOrCreate(
      { name: 'manager' },
      { name: 'manager', description: 'Administrateur système — accès complet', status: true }
    )
    const sellerRole = await Role.firstOrCreate(
      { name: 'seller' },
      { name: 'seller', description: 'Vendeur — ventes & stock personnel', status: true }
    )
    const cashierRole = await Role.firstOrCreate(
      { name: 'cashier' },
      { name: 'cashier', description: 'Caissier — caisse & ventes', status: true }
    )
    const viewerRole = await Role.firstOrCreate(
      { name: 'viewer' },
      { name: 'viewer', description: 'Observateur — lecture seule', status: true }
    )

    // ── 2. Users ──────────────────────────────────────────────────────────
    const usersToSeed = [
      // Managers
      { full_name: 'Admin Manager', email: 'admin@local.test',       phone: '+243000000001', roleId: managerRole.id, password: 'Admin@123456' },
      { full_name: 'Jean-Paul Kiza', email: 'jkiza@local.test',      phone: '+243000000010', roleId: managerRole.id, password: 'Admin@123456' },
      // Sellers
      { full_name: 'Seller One',   email: 'seller1@local.test',      phone: '+243000000002', roleId: sellerRole.id,  password: 'User@123456' },
      { full_name: 'Seller Two',   email: 'seller2@local.test',      phone: '+243000000003', roleId: sellerRole.id,  password: 'User@123456' },
      { full_name: 'Marie Ngozi',  email: 'mngozi@local.test',       phone: '+243000000004', roleId: sellerRole.id,  password: 'User@123456' },
      { full_name: 'Pierre Amani', email: 'pamani@local.test',       phone: '+243000000005', roleId: sellerRole.id,  password: 'User@123456' },
      // Cashiers
      { full_name: 'Cashier One',  email: 'cashier@local.test',      phone: '+243000000006', roleId: cashierRole.id, password: 'User@123456' },
      { full_name: 'Alice Muteba', email: 'amuteba@local.test',      phone: '+243000000007', roleId: cashierRole.id, password: 'User@123456' },
      // Viewers
      { full_name: 'Viewer Read',  email: 'viewer@local.test',       phone: '+243000000008', roleId: viewerRole.id,  password: 'User@123456' },
      { full_name: 'Audit User',   email: 'audit@local.test',        phone: '+243000000009', roleId: viewerRole.id,  password: 'User@123456' },
    ]

    const seededUsers: Record<string, User> = {}
    for (const u of usersToSeed) {
      const user = await User.updateOrCreate(
        { email: u.email },
        {
          full_name: u.full_name,
          email: u.email,
          phoneNumber: u.phone,
          roleId: u.roleId,
          status: true,
        }
      )
      user.password = u.password
      await user.save()
      seededUsers[u.email] = user
    }

    const manager  = seededUsers['admin@local.test']
    const manager2 = seededUsers['jkiza@local.test']
    const seller1  = seededUsers['seller1@local.test']
    const seller2  = seededUsers['seller2@local.test']
    const seller3  = seededUsers['mngozi@local.test']
    const seller4  = seededUsers['pamani@local.test']
    void seededUsers['cashier@local.test'] // cashier created but menu controlled by permissions

    // ── 3. Main Wallet (caisse centrale) ────────────────────────────────
    const mainWallet = await Wallet.firstOrCreate(
      { type: 0 },
      { type: 0, name: 'Caisse Principale', number: 'MGR-CASH-0001', currency: 'USD', balance: 0 }
    )
    if (!mainWallet.number) {
      mainWallet.merge({ number: 'MGR-CASH-0001', currency: 'USD' })
      await mainWallet.save()
    }

    // User wallets
    for (const user of Object.values(seededUsers)) {
      await UserWallet.firstOrCreate(
        { userId: user.id },
        { userId: user.id, type: 0, name: 'Wallet Personnel', number: `USR-${user.id.slice(0, 6)}`, currency: 'USD', balance: 0 }
      )
    }

    // ── 4. Catalog ───────────────────────────────────────────────────────
    const allProducts: Product[] = []
    for (const cat of CATALOG) {
      const category = await Category.firstOrCreate(
        { designation: cat.designation },
        { designation: cat.designation, description: cat.description }
      )
      for (const sub of cat.subs) {
        const subCategory = await SubCategory.firstOrCreate(
          { categoryId: category.id, designation: sub.designation },
          { categoryId: category.id, designation: sub.designation, description: sub.description }
        )
        for (const p of sub.products) {
          const product = await Product.firstOrCreate(
            { designation: p.designation, subCategoryId: subCategory.id },
            {
              designation: p.designation,
              description: p.description,
              subCategoryId: subCategory.id,
              characteristics: p.characteristics,
              min_price: p.min_price,
              max_price: p.max_price,
            }
          )
          allProducts.push(product)
        }
      }
    }

    // ── 5. Main stock — tous les produits bien approvisionnés ────────────
    for (const product of allProducts) {
      const stock = await MainStock.updateOrCreate(
        { productId: product.id },
        { productId: product.id, qt: 100, status: true }
      )
      if (stock.qt < 20) {
        stock.qt = 100
        await stock.save()
      }
    }

    // ── 6. Supply headers (approvisionnements de l'admin) ────────────────
    const suppliers = [
      { name: 'LOUISE KIZA', email: 'lkiza@supplier.test', phone: '+243800000001', address: 'Goma' },
      { name: 'GRACE SUPPLY',email: 'grace@supplier.test', phone: '+243800000002', address: 'Kinshasa' },
      { name: 'PRO TECH RDC', email: 'tech@supplier.test', phone: '+243800000003', address: 'Lubumbashi' },
    ]

    const supplyScenarios = [
      { label: 'GOMA-SUP-001', status: 2, supplier: suppliers[0], daysAgoN: 20, productIndices: [0, 1, 2] },
      { label: 'GOMA-SUP-002', status: 2, supplier: suppliers[0], daysAgoN: 15, productIndices: [3, 4, 5] },
      { label: 'KIN-SUP-001',  status: 1, supplier: suppliers[1], daysAgoN: 10, productIndices: [6, 7, 8] },
      { label: 'KIN-SUP-002',  status: 0, supplier: suppliers[1], daysAgoN: 5,  productIndices: [9, 10, 11] },
      { label: 'LUB-SUP-001',  status: 0, supplier: suppliers[2], daysAgoN: 2,  productIndices: [12, 13] },
    ]

    for (const sc of supplyScenarios) {
      const header = await SupplyHeader.firstOrCreate(
        { label: sc.label },
        {
          label: sc.label,
          description: `Approvisionnement ${sc.label}`,
          supplier_info: sc.supplier,
          date_of_issue: daysAgo(sc.daysAgoN),
          currency: 'USD',
          status: sc.status,
        }
      )
      const stockItems = await MainStock.query()
        .whereIn('product_id', sc.productIndices.map((i) => allProducts[i]?.id).filter(Boolean))
        .select(['id', 'product_id', 'qt'])

      await SupplyDetail.updateOrCreateMany(
        ['supplyHeaderId', 'mainStockId'],
        stockItems.map((s, idx) => ({
          supplyHeaderId: header.id,
          mainStockId: s.id,
          qt: 20 + idx * 5,
          price: allProducts.find((p) => p.id === s.productId)?.max_price ?? 10,
        }))
      )
    }

    // ── 7. User stock — distribuer des produits aux vendeurs ─────────────
    const stockGroups = [
      { userId: seller1.id, productIndices: [0, 1, 3, 4, 5, 6],  baseQty: 15 },
      { userId: seller2.id, productIndices: [2, 7, 8, 9, 10, 11], baseQty: 12 },
      { userId: seller3.id, productIndices: [12, 13, 14, 15, 16], baseQty: 10 },
      { userId: seller4.id, productIndices: [0, 3, 17, 18, 19],   baseQty: 8  },
    ]

    for (const sg of stockGroups) {
      await UserProduct.updateOrCreateMany(
        ['userId', 'productId'],
        sg.productIndices
          .map((i) => allProducts[i])
          .filter(Boolean)
          .map((p, idx) => ({
            userId: sg.userId,
            productId: p.id,
            qt: sg.baseQty + idx * 2,
            status: true,
          }))
      )
    }

    // ── 8. User supply requests (demandes des vendeurs) ──────────────────
    const userSupplyScenarios = [
      {
        label: 'GOMA', customerId: seller1.id, providerId: manager.id,
        supplier: suppliers[0], daysAgoN: 12, status: 1, comment: [{ text: 'Livré avec succès' }],
        productIndices: [0, 1],
      },
      {
        label: 'GOMA', customerId: seller2.id, providerId: manager.id,
        supplier: suppliers[0], daysAgoN: 10, status: 1, comment: [{ text: 'Partiel — 2 articles manquants' }],
        productIndices: [2, 3],
      },
      {
        label: 'GOMA', customerId: seller3.id, providerId: manager.id,
        supplier: suppliers[0], daysAgoN: 5, status: 0, comment: [],
        productIndices: [4, 5],
      },
      {
        label: 'GOMA', customerId: seller1.id, providerId: manager2.id,
        supplier: suppliers[1], daysAgoN: 3, status: 1, comment: [{ text: 'En cours de traitement' }],
        productIndices: [6, 7, 8],
      },
      {
        label: 'GOMA', customerId: seller4.id, providerId: manager.id,
        supplier: suppliers[2], daysAgoN: 1, status: 0, comment: [],
        productIndices: [9, 10],
      },
      {
        label: 'GOMA', customerId: seller2.id, providerId: manager2.id,
        supplier: suppliers[0], daysAgoN: 0, status: 0, comment: [],
        productIndices: [12, 13],
      },
    ]

    const customerNames: Record<string, string> = {
      [seller1.id]: 'FIDELINE',
      [seller2.id]: 'EUNICE',
      [seller3.id]: 'JUSTINE',
      [seller4.id]: 'ROGER',
    }

    for (const [idx, sc] of userSupplyScenarios.entries()) {
      const header = await UserSupplyHeader.firstOrCreate(
        { label: `${sc.label}-${customerNames[sc.customerId]}-${idx + 1}` },
        {
          label: `${sc.label}-${customerNames[sc.customerId]}-${idx + 1}`,
          description: `Demande de réapprovisionnement`,
          customerId: sc.customerId,
          providerId: sc.providerId,
          supplier_info: sc.supplier,
          date_of_issue: daysAgo(sc.daysAgoN),
          provider_origin: 'manager',
          status: sc.status,
          comment: sc.comment,
        }
      )

      await UserSupplyDetail.updateOrCreateMany(
        ['userSupplyHeaderId', 'productId'],
        sc.productIndices
          .map((i) => allProducts[i])
          .filter(Boolean)
          .map((p, pIdx) => ({
            userSupplyHeaderId: header.id,
            productId: p.id,
            qt: 3 + pIdx,
          }))
      )
    }

    // ── 9. Sales — scénarios variés ───────────────────────────────────────
    const customers = [
      { name: 'Client Dupont',   phone: '+243111111111', address: 'Gombe' },
      { name: 'Client Mumbere', phone: '+243111111112', address: 'Ngaliema' },
      { name: 'Client Kalanga',  phone: '+243111111113', address: 'Limete' },
      { name: 'Client Mbuyi',   phone: '+243111111114', address: 'Barumbu' },
      { name: 'Client Safi',    phone: '+243111111115', address: 'Kintambo' },
    ]

    const saleScenarios = [
      // Manager sales — 20 jours écoulés, payées
      { comment: 'seed:mgr-sale-01', userId: manager.id, type_seller: 'manager', customer: customers[0], daysAgoN: 20, paid: true, productIndices: [0, 3] },
      { comment: 'seed:mgr-sale-02', userId: manager.id, type_seller: 'manager', customer: customers[1], daysAgoN: 18, paid: true, productIndices: [1, 4] },
      { comment: 'seed:mgr-sale-03', userId: manager2.id, type_seller: 'manager', customer: customers[2], daysAgoN: 15, paid: true, productIndices: [2, 5] },
      // Manager sales — récentes, impayées
      { comment: 'seed:mgr-sale-04', userId: manager.id, type_seller: 'manager', customer: customers[3], daysAgoN: 8,  paid: false, productIndices: [6, 7] },
      { comment: 'seed:mgr-sale-05', userId: manager2.id, type_seller: 'manager', customer: customers[4], daysAgoN: 3,  paid: false, productIndices: [8, 9] },
      // Seller1 sales
      { comment: 'seed:sel1-sale-01', userId: seller1.id, type_seller: 'user', customer: customers[0], daysAgoN: 19, paid: true,  productIndices: [0, 3, 5] },
      { comment: 'seed:sel1-sale-02', userId: seller1.id, type_seller: 'user', customer: customers[2], daysAgoN: 14, paid: false, productIndices: [1, 4] },
      { comment: 'seed:sel1-sale-03', userId: seller1.id, type_seller: 'user', customer: customers[4], daysAgoN: 7,  paid: true,  productIndices: [3, 6] },
      { comment: 'seed:sel1-sale-04', userId: seller1.id, type_seller: 'user', customer: customers[1], daysAgoN: 2,  paid: false, productIndices: [0] },
      // Seller2 sales
      { comment: 'seed:sel2-sale-01', userId: seller2.id, type_seller: 'user', customer: customers[3], daysAgoN: 16, paid: true,  productIndices: [7, 8] },
      { comment: 'seed:sel2-sale-02', userId: seller2.id, type_seller: 'user', customer: customers[0], daysAgoN: 11, paid: false, productIndices: [9, 10] },
      { comment: 'seed:sel2-sale-03', userId: seller2.id, type_seller: 'user', customer: customers[2], daysAgoN: 4,  paid: true,  productIndices: [11, 12] },
      // Seller3 sales
      { comment: 'seed:sel3-sale-01', userId: seller3.id, type_seller: 'user', customer: customers[1], daysAgoN: 13, paid: true,  productIndices: [12, 13] },
      { comment: 'seed:sel3-sale-02', userId: seller3.id, type_seller: 'user', customer: customers[4], daysAgoN: 6,  paid: false, productIndices: [14] },
      // Seller4 sales
      { comment: 'seed:sel4-sale-01', userId: seller4.id, type_seller: 'user', customer: customers[3], daysAgoN: 9,  paid: true,  productIndices: [17, 18] },
      { comment: 'seed:sel4-sale-02', userId: seller4.id, type_seller: 'user', customer: customers[2], daysAgoN: 1,  paid: false, productIndices: [0, 3] },
    ]

    for (const sc of saleScenarios) {
      const saleProductsList = sc.productIndices
        .map((i) => allProducts[i])
        .filter(Boolean)

      if (saleProductsList.length === 0) continue

      const sale = await Sale.updateOrCreate(
        { comment: sc.comment },
        {
          userId: sc.userId,
          type_seller: sc.type_seller as 'manager' | 'user',
          type_sale: 0,
          customer_info: sc.customer,
          comment: sc.comment,
          discount: 0,
          guarantee: 7,
          total_price: 0,
          total_products: 0,
          balance: 0,
          is_paid: false,
          date_of_issue: daysAgo(sc.daysAgoN),
          status: 0,
        }
      )

      const details = saleProductsList.map((p, idx) => ({
        saleId: sale.id,
        productId: p.id,
        qt: 1 + (idx % 3),
        price: p.max_price,
        discount: 0,
      }))

      await SaleDetail.updateOrCreateMany(['saleId', 'productId'], details)

      const total = details.reduce((acc, d) => acc + d.price * d.qt, 0)
      const paid  = sc.paid ? total : Math.round(total * 0.5)
      const balance = total - paid

      sale.merge({ total_price: total, total_products: details.length, balance, is_paid: balance === 0 })
      await sale.save()

      const existingTxn = await Transaction.query()
        .where('item_id', sale.id)
        .where('action', 'sell')
        .first()

      if (!existingTxn && total > 0) {
        await TransactionService.sale_payment_transaction(sale, paid, balance, balance === 0)
      }
    }

    // ── 10. Extra cash transactions (mouvements de caisse libres) ─────────
    const extraTransactions = [
      { amount: 500,  comment: 'Apport initial de caisse' },
      { amount: 300,  comment: 'Remboursement client avance' },
      { amount: 200,  comment: 'Dépôt client — commande spéciale' },
      { amount: -120, comment: 'Achat fournitures bureau' },
      { amount: -80,  comment: 'Frais de livraison' },
    ]

    for (const tx of extraTransactions) {
      const exists = await Transaction.query().where('comment', tx.comment).first()
      if (!exists) {
        const type = tx.amount >= 0 ? E_TRANSACTION_TYPE.INPUT : E_TRANSACTION_TYPE.OUTPUT
        await TransactionService.make_transaction([
          {
            issuer_id: manager.id,
            type,
            amount: Math.abs(tx.amount),
            action: E_TRANSACTION_ACTION.OTHER,
            status: E_TRANSACTION_STATUS.APPROVED,
            of: 'manager',
            comment: tx.comment,
          },
        ])

        // Update main wallet balance
        const abs = Math.abs(tx.amount)
        type === E_TRANSACTION_TYPE.INPUT
          ? await Wallet.query().where('id', mainWallet.id).increment('balance', abs)
          : await Wallet.query().where('id', mainWallet.id).decrement('balance', abs)
      }
    }
  }
}
