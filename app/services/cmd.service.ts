/* eslint-disable @typescript-eslint/naming-convention */
import { CONFIG, E_TRANSACTION_TYPE, PERMISSION_ACTIONS } from '#utils/enums'
import RolePermission from '#models/role_permission'
import logger from '@adonisjs/core/services/logger'
import Transaction from '#models/transaction'
import UserWallet from '#models/user_wallet'
import Permission from '#models/permission'
import Wallet from '#models/wallet'
import User from '#models/user'
import Role from '#models/role'
import ora from 'ora'

export default class CmdService {
  async configure_user(prompt: any) {
    const spinner = ora('Checking for "super admin" role...').start()

    let superAdminRole = await Role.findBy('name', CONFIG.MANAGER_ROLE)
    if (!superAdminRole) {
      superAdminRole = await Role.create({
        name: CONFIG.MANAGER_ROLE,
        description: 'Manager of system',
      })
      spinner.succeed('Role created.')
    }

    spinner.stop()
    // Ask for username
    const full_name = await prompt.ask('Enter the full name:')
    const email = await prompt.ask('Enter the email:')

    // Check existing roles
    spinner.start('Retrieving existing roles...')
    const roles = await Role.all()

    if (roles.length === 0) {
      spinner.fail("No roles available. Create a role first with 'config role'")
      return
    }
    spinner.succeed('Roles retrieved.')

    // Select role
    const roleNames = roles.map((role) => role.name)
    const selectedRole = await prompt.choice('Choose a role:', roleNames)
    const role = roles.find((role_item) => role_item.name === selectedRole)

    if (!role) {
      spinner.fail('Invalid role selected.')
      return
    }

    //-:: Create user
    spinner.info('Creating user account.')
    const user = await User.create({ full_name, email, roleId: role.id })
    spinner.succeed(`User '${user.full_name}' created successfully.`)
  }

  async configure_role(prompt: any) {
    const name = await prompt.ask('Enter the role name:')
    const description = await prompt.ask('Enter a description (optional):', {
      require: false,
    })

    const spinner = ora(`Checking if role '${name}' exists...`).start()
    const is_exist = await Role.findBy('name', name.toLowerCase())
    if (is_exist) {
      spinner.fail('This role already exists.')
      return
    }

    spinner.start('Creating role')
    await Role.create({ name: name.toLowerCase(), description })
    spinner.succeed('Role created successfully.')
  }

  async configure_module(prompt: any) {
    const module = await prompt.ask('Enter the module name:')
    const path = await prompt.ask('Enter a path:')

    //
    const spinner = ora(`Checking if module '${module}' exists...`).start()
    const is_exist = await Permission.findBy('module', module)
    if (is_exist) {
      spinner.fail('This module already exists.')
      return
    }

    //
    spinner.start('Creating module in process...')
    const inputs = Object.values(PERMISSION_ACTIONS).map((action) => ({
      module: module,
      path: path,
      action,
    }))

    //
    try {
      //
      const permissions = await Permission.createMany(inputs)
      const role = await Role.firstOrCreate({
        name: CONFIG.MANAGER_ROLE,
      })
      if (role) {
        const permission_ids = permissions.map((p) => ({
          permissionId: p.id,
          roleId: role.id,
        }))

        await RolePermission.createMany(permission_ids)
      }
    } catch (error) {
      logger.error(error)
    }

    spinner.succeed('Module created successfully.')
  }

  // Fix wallet balance
  async fix_wallet(prompt: any) {
    const type = await prompt.choice('Choose the type of configuration :', ['user', 'manager'])

    switch (type) {
      case 'user':
        await this.user_wallet()
        break
      case 'manager':
        await this.manager_wallet()
        break
      default:
        logger.error('Invalid type. Use "user" | "manager".')
    }
  }

  // manager wallet balance
  async manager_wallet() {
    try {
      const spinner = ora(`Checking if module 'manager' exists...`).start()
      const wallet = await Wallet.first()
      if (!wallet) {
        logger.error('No manager wallet found')
        return
      }

      // Get all manager transactions with totals
      const transactions = await Transaction.query()
        .select(['type'])
        .sum('amount as total_amount')
        .where('of', 'manager')
        .groupBy(['type'])

      // Calculate balance directly from the grouped results
      const total_input =
        transactions.find((t) => t.type === E_TRANSACTION_TYPE.INPUT)?.$extras.total_amount || 0
      const total_output =
        transactions.find((t) => t.type === E_TRANSACTION_TYPE.OUTPUT)?.$extras.total_amount || 0

      // Update wallet balance
      wallet.balance = total_input - total_output
      await wallet.save()

      // Log the results
      const result = {
        total_input: total_input,
        total_output: total_output,
        final_balance: total_input - total_output,
      }
      console.table(result)
      spinner.succeed('Manager wallet balance updated successfully.')
    } catch (error) {
      logger.error(error)
    }
  }

  // for all user wallet balance
  async user_wallet() {
    try {
      const spinner = ora(`Checking if module 'user' exists...`).start()
      const wallets = await UserWallet.all()
      if (!wallets) {
        logger.error('No user wallet found')
        return
      }

      // Get all user transactions with their user_id
      const _spinner = ora(`Getting all user transactions with their user_id...`).start()
      _spinner.succeed('User transactions retrieved successfully.')

      // Process each user's transactions
      const results = []

      // Group transactions by user and type
      const userTransactions = await Transaction.query()
        .select(['type', 'issuer_id'])
        .sum('amount as total_amount')
        .where('of', 'user')
        .groupBy(['type', 'issuer_id'])

      for (const wallet of wallets) {
        const _spinner_2 = ora(`Processing user transactions for user ${wallet.userId}...`).start()

        // Get user's transactions
        const userTrans = userTransactions.filter((t) => t.issuer_id === wallet.userId)
        console.log(`\n`)
        const _result = await this.verify_transactions(wallet, userTrans)
        results.push(_result)

        _spinner_2.succeed(`User ${wallet.userId} wallet updated successfully.`)
      }

      // Log final results
      console.table(results)
      spinner.succeed('All user wallet balances updated successfully.')
    } catch (error) {
      logger.error(error)
    }
  }

  // user wallet balance
  async verify_transactions(wallet: UserWallet, userTransactions: Transaction[]): Promise<any> {
    try {
      const total_input =
        userTransactions.find((t) => t.type === E_TRANSACTION_TYPE.INPUT)?.$extras.total_amount || 0
      const total_output =
        userTransactions.find((t) => t.type === E_TRANSACTION_TYPE.OUTPUT)?.$extras.total_amount ||
        0

      console.log(total_input, total_output)
      console.log(wallet.balance + `\n`)
      // Update wallet balance
      wallet.balance = total_input - total_output
      await wallet.save()

      // Add to results for logging
      return {
        user_id: wallet.userId,
        total_input: total_input,
        total_output: total_output,
        final_balance: wallet.balance,
      }
    } catch (error) {
      logger.error(error)
    }
  }
}
