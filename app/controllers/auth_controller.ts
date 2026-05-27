import { forget_password_validator, login, reset_password_validator } from '#validators/auth'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import api_response from '#utils/api_response'
import User from '#models/user'

export default class AuthController {
  async store({ request, response, auth }: HttpContext) {
    const { email, password } = await request.validateUsing(login)
    const user = await User.verifyCredentials(email, password)
    try {
      if (!user.status) return response.notFound(api_response().error('User is not active'))

      await Promise.all([user.load('role'), user.load('_special_permissions')])
      const token = await auth.use('api').createToken(user)

      response.ok(
        api_response().success(
          {
            user: user,
            token: token,
          },
          'Login successful'
        )
      )
    } catch (error) {
      logger.error(error)
      response.notFound(api_response().error('Something went wrong'))
    }
  }

  /**
   * forget password flow
   *  1. send email (forget_password_validator (email)) and rexturn token for 10 minutes
   *  2. reset password
   */

  async forget({ request, response, auth }: HttpContext) {
    try {
      const { email } = await request.validateUsing(forget_password_validator)
      const user = await User.findBy('email', email)
      if (!user) return response.notFound(api_response().error('User not found'))

      const token = await auth.use('api').createToken(user, [], { expiresIn: '10m' })
      return response.ok(
        api_response().success(
          {
            token: token,
          },
          'Forget password successful'
        )
      )
    } catch (error) {
      logger.error(error)
      response.notFound(api_response().error('Something went wrong'))
    }
  }

  async reset({ request, response, auth }: HttpContext) {
    const { password } = await request.validateUsing(reset_password_validator)
    try {
      const user = auth.use('api').user!
      if (!user) return response.notFound(api_response().error('User not found'))

      // user.pass
      await user.merge({ password }).save()
      auth.use('api').invalidateToken()
      return response.ok(api_response().success({ user }, 'Password reset successful'))
    } catch (error) {
      logger.error(error)
      response.notFound(api_response().error('Something went wrong'))
    }
  }

  async destroy({ response, auth }: HttpContext) {
    try {
      await auth.use('api').invalidateToken()
      return response.ok(api_response().success(null, 'Logout successful'))
    } catch (error) {
      logger.error(error)
      response.notFound(api_response().error('Something went wrong'))
    }
  }
}
