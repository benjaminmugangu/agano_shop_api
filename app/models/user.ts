/* eslint-disable @typescript-eslint/naming-convention */
import {
  afterCreate,
  BaseModel,
  beforeCreate,
  belongsTo,
  column,
  computed,
  manyToMany,
} from '@adonisjs/lucid/orm'
import type { BelongsTo, ManyToMany } from '@adonisjs/lucid/types/relations'
import { DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { SoftDeletes } from 'adonis-lucid-soft-deletes'
import { GROUPED_ROLE_PERMISSIONS } from '#utils/types'
import { compose } from '@adonisjs/core/helpers'
import hash from '@adonisjs/core/services/hash'
import Generate from '../utils/generate.js'
import Permission from './permission.js'
import { DateTime } from 'luxon'
import Role from './role.js'
import UserWallet from './user_wallet.js'
import Sender from '#events/sender'
import env from '#start/env'

const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
  uids: ['email', 'username'],
  passwordColumnName: 'password',
})

export default class User extends compose(BaseModel, AuthFinder, SoftDeletes) {
  static accessTokens = DbAccessTokensProvider.forModel(User, {
    tokenSecretLength: 20,
  })

  @column({ isPrimary: true })
  declare id: string

  @column({ serializeAs: 'full_name' })
  declare full_name: string

  @column()
  declare username: string

  @column({ serializeAs: 'role_id' })
  declare roleId: string

  @column()
  declare email: string

  @column({ serializeAs: 'phone_number' })
  declare phoneNumber: string

  @column({ serializeAs: null })
  declare password: string

  @column()
  declare avatar: string | null

  @column()
  declare status: boolean

  @column.dateTime({ autoCreate: true, serializeAs: 'created_at' })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true, serializeAs: 'updated_at' })
  declare updatedAt: DateTime | null

  @column.dateTime({ serializeAs: 'deleted_at' })
  declare deletedAt: DateTime | null

  //
  private static _password: string = ''
  @beforeCreate()
  static generateId(user: User) {
    this._password = Generate.random_password(12)
    console.log('-:: Password generated: ', this._password)
    //
    user.id = crypto.randomUUID()
    const first_word = user.full_name?.trim().split(/\s+/)[0] || ''
    user.username = '@' + first_word.toLowerCase() + Generate.random_number(100, 99999)
    user.password = this._password
  }

  @afterCreate()
  static async send_email(user: User) {
    // 1) Ensure wallet exists (use the same transaction client when the user is created inside a transaction)
    const createOptions = user.$trx ? ({ client: user.$trx } as any) : undefined
    await UserWallet.firstOrCreate(
      { userId: user.id },
      { userId: user.id, balance: 0 },
      createOptions
    )

    if (this.shouldSkipCredentialsEmail(user)) {
      this._password = ''
      return
    }

    // 2) Send credentials email via SMTP
    Sender.dispatch({
      type: 'email',
      payload: {
        to: user.email,
        template: 'credentials',
        data: {
          app_link: env.get('APP_URL') || env.get('DEV_APP_URL') || '',
          full_name: user.full_name,
          user_email: user.email,
          user_password: this._password,
        },
      },
    })

    this._password = ''
  }

  private static shouldSkipCredentialsEmail(user: User) {
    return env.get('DISABLE_USER_EMAILS') === 'true' || user.email.endsWith('.test')
  }

  @belongsTo(() => Role, {
    onQuery(query) {
      query.select(['id', 'name', 'description']).preload('_permissions')
    },
  })
  declare role: BelongsTo<typeof Role>

  @manyToMany(() => Permission, {
    pivotTable: 'special_permissions',
    relatedKey: 'id',
    serializeAs: null,
  })
  declare _special_permissions: ManyToMany<typeof Permission>

  @computed({ serializeAs: 'special_permissions' })
  get special_permissions() {
    return this._special_permissions ? this.groupe_permission(this._special_permissions) : []
  }

  @computed({ serializeAs: 'role_name' })
  get role_name() {
    return this.role?.name
  }

  groupe_permission = (permissions: Permission[]) => {
    const grouped = permissions.reduce((acc, permission) => {
      const existing = acc.find((item) => item.module === permission.module)

      if (existing) {
        // Évite les doublons d'action
        if (!existing.actions.includes(permission.action)) {
          existing.actions.push(permission.action)
        }
      } else {
        acc.push({
          module: permission.module,
          path: permission.path || '?',
          actions: [permission.action],
        })
      }

      return acc
    }, [] as GROUPED_ROLE_PERMISSIONS[])

    return grouped
  }
}
