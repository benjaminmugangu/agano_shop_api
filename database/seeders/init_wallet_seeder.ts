/* eslint-disable @typescript-eslint/naming-convention */
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import UserWallet from '#models/user_wallet'
import db from '@adonisjs/lucid/services/db'
import Wallet from '#models/wallet'
import User from '#models/user'

export default class extends BaseSeeder {
  async run() {
    // users wallets
    const users = await User.query().select('id')
    const user_payload = users.map((user) => ({
      userId: user.id,
      type: 0,
      name: 'Main Wallet',
    }))

    await db.transaction(async (trx) => {
      await Promise.all([
        Wallet.firstOrCreate(
          { type: 0 },
          {
            type: 0,
            name: 'Main Wallet',
          },
          { client: trx }
        ),
        UserWallet.updateOrCreateMany(['userId', 'type'], user_payload, { client: trx }),
      ])
    })
  }
}
