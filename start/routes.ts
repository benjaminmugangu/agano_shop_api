/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'
import '#start/routes/user_products'
import '#start/routes/cash_register'
import '#start/routes/transaction'
import '#start/routes/admin'
import '#start/routes/config'
import '#start/routes/auth'
import '#start/routes/user'
import '#start/routes/sale'
import '#start/routes/dashboard'
import '#start/routes/notification'

router.get('/', async () => {
  return {
    name: 'agano-shop',
    version: '1.0.0',
    description: 'Agano Shop API',
    author: 'Issoni-Takashi',
    license: 'MIT',
  }
})

router.get('/health', async ({ response }) => {
  return response.ok({ status: 'ok', timestamp: new Date().toISOString() })
})
