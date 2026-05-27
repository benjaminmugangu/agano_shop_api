/* eslint-disable @typescript-eslint/naming-convention */
import User from '#models/user'
import UserWallet from '#models/user_wallet'
import logger from '@adonisjs/core/services/logger'
import { BaseSeeder } from '@adonisjs/lucid/seeders'

export default class extends BaseSeeder {
  async run() {
    // filter user
    const user_wallets = await UserWallet.query().select('user_id')
    const user_ids = user_wallets?.map((user_wallet) => user_wallet.userId)

    // create user wallet
    const users = await User.query().select('id').whereNotIn('id', user_ids)
    const inputs = []
    for (const user of users) {
      inputs.push({
        userId: user.id,
        balance: 0,
      })
    }

    await UserWallet.updateOrCreateMany('userId', inputs)
    logger.info('+- User wallet created')
  }
}
