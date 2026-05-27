import Transaction from '#models/transaction'
import User from '#models/user'
import logger from '@adonisjs/core/services/logger'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import ora from 'ora'

export default class extends BaseSeeder {
  async run() {
    try {
      // Write your database queries inside the run method
      const spinner = ora(`Checking if module 'manager' exists...`).start()

      spinner.start('Checking for "super admin" role...')
      const user = await User.query()
        .whereHas('role', (query) => {
          query.where('name', 'manager')
        })
        .first()

      if (!user) {
        spinner.fail('No manager found')
        return
      }

      spinner.start('Updating transactions...')
      await Promise.all([
        Transaction.query().where('issuer_id', user.id).update({ of: 'manager' }),
        Transaction.query().whereNot('issuer_id', user.id).update({ of: 'user' }),
      ])
      spinner.succeed('Transactions updated successfully.')
    } catch (error) {
      logger.error(error)
    }
  }
}
