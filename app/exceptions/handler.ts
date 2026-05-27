import app from '@adonisjs/core/services/app'
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import { errors as validation_err } from '@vinejs/vine'
import { errors } from '@adonisjs/auth'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: any, ctx: HttpContext) {
    if (error instanceof validation_err.E_VALIDATION_ERROR)
      return ctx.response.status(error.status || 501).send({
        status: false,
        message: error.messages[0].detail,
      })

    if (error instanceof errors.E_INVALID_CREDENTIALS)
      return ctx.response.status(error.status || 501).send({
        status: false,
        message: error.message,
      })

    return ctx.response.status(error.status || 501).send({
      status: false,
      message: error.message,
    })
  }

  /**
   * The method is used to report error to the logging service or
   * the third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
