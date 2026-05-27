import Incrementor from '#models/incrementor'
import { BaseSeeder } from '@adonisjs/lucid/seeders'

export default class extends BaseSeeder {
  async run() {
    // Ensure incrementor exists (idempotent seeder)
    await Incrementor.firstOrCreate(
      { type: 0 },
      {
        type: 0,
        value: 0,
      }
    )
  }
}
