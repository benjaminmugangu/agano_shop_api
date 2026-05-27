import RobotSystemEvent from '#events/robot_system'
/* eslint-disable @typescript-eslint/naming-convention */
import type { HttpContext } from '@adonisjs/core/http'
import api_response from '#utils/api_response'
import User from '#models/user'
import UtilsService from '#services/utils.service'
import { inject } from '@adonisjs/core'
import {
  create_user_validator,
  user_change_password_validator,
  user_change_role_validator,
  user_change_status_validator,
  user_update_validator,
} from '#validators/user'
import SpecialPermission from '#models/special_permission'
import { CONFIG } from '#utils/enums'
import env from '#start/env'
import AuthAccessToken from '#models/auth_access_token'
import Generate from '#utils/generate'
import SendService from '#services/sender.service'

@inject()
export default class UsersController {
  constructor(public utils_service: UtilsService) {}

  //
  search_columns = ['full_name', 'email', 'username']
  model_preloads = ['role', 'role._permissions', '_special_permissions']

  async index({ request, response }: HttpContext) {
    try {
      const { page = 1, limit = 10, q = '' } = request.only(['page', 'limit', 'q'])
      const query = User.query().if(q, (search_q) => {
        this.search_columns.forEach((column) => {
          search_q.orWhereILike(column, `%${q}%`)
        })
      })

      const users = await query.preload('role').orderBy('created_at', 'desc').paginate(page, limit)
      return response.ok(api_response().success(users))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async show({ request, response }: HttpContext) {
    try {
      const user_request = User.query().where('id', request.param('id'))
      this.utils_service.apply_nested_preloads(user_request, this.model_preloads)
      const user = await user_request.first()
      if (!user) return response.notFound(api_response().error('User not found.'))
      return response.ok(api_response().success(user))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async me({ response, auth }: HttpContext) {
    try {
      const user_request = User.query().where('id', auth.user!.id)
      this.utils_service.apply_nested_preloads(user_request, this.model_preloads)

      const user = await user_request.first()
      if (!user) return response.notFound(api_response().error('User not found.'))
      return response.ok(api_response().success(user))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async change_password({ request, response, auth }: HttpContext) {
    const payload = await request.validateUsing(user_change_password_validator)
    try {
      const find_user = auth.user
      if (!find_user) return response.notFound(api_response().error('User not found.'))

      const verify_hold_password = await find_user.verifyPassword(payload.hold_password)
      if (!verify_hold_password)
        return response.notFound(api_response().error('Hold password is incorrect.'))

      const user = await find_user.merge({ password: payload.password }).save()
      return response.created(api_response().success(user))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(create_user_validator)
    try {
      // this.utils_service.send_email_with_smtp(payload.email)
      const user = await User.create(payload)
      return response.created(api_response().success(user))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update({ request, response, auth }: HttpContext) {
    const payload = await request.validateUsing(user_update_validator, {
      meta: {
        id: auth.user!.id,
      },
    })
    try {
      const find_user = auth.user
      if (!find_user) return response.notFound(api_response().error('User not found.'))

      const user = await find_user.merge(payload).save()
      return response.created(api_response().success(user))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update_role({ request, response }: HttpContext) {
    const payload = await request.validateUsing(user_change_role_validator)
    try {
      const find_user = await User.findBy('id', request.param('id'))
      if (!find_user) return response.notFound(api_response().error('User not found.'))

      if (find_user.roleId === payload.role_id)
        return response.conflict(api_response().error('User role is the same.'))

      const [user, _] = await Promise.all([
        find_user.merge({ roleId: payload.role_id }).save(),
        SpecialPermission.query().where('user_id', find_user.id).delete(),
        AuthAccessToken.query().where('tokenable_id', find_user.id).delete(),
      ])
      return response.created(api_response().success(user))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async update_status({ request, response, auth }: HttpContext) {
    const payload = await request.validateUsing(user_change_status_validator)
    try {
      //
      const find_user = await User.findBy('id', request.param('id'))
      if (!find_user) return response.notFound(api_response().error('User not found.'))

      //.
      if (find_user.id === auth.user!.id)
        return response.ok(api_response().success(null, 'User status cannot be changed.'))

      //.
      if (payload.status === true) {
        RobotSystemEvent.dispatch({
          callback: () => {
            AuthAccessToken.query().where('tokenable_id', find_user.id).delete()
          },
        })
      }

      const user = await find_user.merge({ status: payload.status }).save()
      return response.created(api_response().success(user))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  //
  proposal_search_columns = ['full_name', 'phone_number', 'username']

  async recipients({ request, response, auth }: HttpContext) {
    try {
      const { page = 1, limit = 50, q = '' } = request.only(['page', 'limit', 'q'])

      const query = User.query()
        .select(['id', 'full_name', 'phone_number', 'username', 'email', 'role_id'])
        .whereNot('id', auth.user!.id)
        .if(q, (search_q) => {
          this.proposal_search_columns.forEach((column) => {
            search_q.orWhereILike(column, `%${q}%`)
          })
        })

      const users = await query.preload('role').orderBy('full_name', 'asc').paginate(page, limit)
      return response.ok(api_response().success(users))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async users_proposal({ request, response, auth }: HttpContext) {
    try {
      const {
        page = 1,
        limit = 10,
        q = '',
        users = `[]`,
      } = request.only(['page', 'limit', 'q', 'users'])

      // verify products

      const transformed = users || []
      const parsed = transformed.replace(/'/g, '"') // fallback fix
      const users_ids = JSON.parse(parsed)

      if (!Array.isArray(users_ids)) {
        return response.badRequest(api_response().error('Invalid users format'))
      }

      users_ids.push(auth.user!.id)
      const query = User.query()
        .select(['id', 'full_name', 'phone_number', 'username', 'email', 'role_id'])
        .whereHas('role', (role_query) => {
          role_query.where('name', '!=', CONFIG.MANAGER_ROLE)
        })
        .if(users_ids.length, (_query) => {
          _query.whereNotIn('id', users_ids)
        })
        .if(q, (search_q) => {
          this.proposal_search_columns.forEach((column) => {
            search_q.orWhereILike(column, `%${q}%`)
          })
        })

      const main_users = await query.orderBy('full_name', 'asc').paginate(page, limit)
      return response.ok(api_response().success(main_users))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  async resend_invitation({ request, response }: HttpContext) {
    try {
      const find_user = await User.findBy('id', request.param('id'))
      if (!find_user) return response.notFound(api_response().error('User not found.'))

      const new_password = Generate.random_password(12)
      await find_user.merge({ password: new_password }).save()

      // Appel synchrone direct — on attend la confirmation d'envoi
      const svc = new SendService()
      await svc.email({
        to: find_user.email,
        template: 'credentials',
        data: {
          app_link: env.get('APP_URL') || env.get('DEV_APP_URL') || '',
          full_name: find_user.full_name,
          user_email: find_user.email,
          user_password: new_password,
        },
      })

      return response.ok(api_response().success(null, 'Invitation envoyée avec succès.'))
    } catch (error) {
      return response.status(error.status || 501).json(api_response().error(error.message))
    }
  }

  //
  async send_email({ response }: HttpContext) {
    // Test synchrone — affiche l'erreur réelle si l'envoi échoue
    try {
      const svc = new SendService()
      await svc.email({
        to: 'benflux.20@gmail.com',
        template: 'credentials',
        data: {
          app_link: env.get('DEV_APP_URL') || 'http://localhost:3000',
          full_name: 'Test User',
          user_email: 'benflux.20@gmail.com',
          user_password: 'TestPass123!',
        },
      })
      return response.ok(api_response().success(null, 'Email envoyé avec succès (synchrone).'))
    } catch (error) {
      console.error('[send_email test] ERREUR:', error)
      return response.status(500).json(api_response().error(`Erreur SMTP: ${error.message}`))
    }
  }
}
