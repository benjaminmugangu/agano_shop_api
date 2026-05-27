import Notification from '#models/notification'
import api_response from '#utils/api_response'
import type { HttpContext } from '@adonisjs/core/http'

export default class NotificationsController {
  async index({ request, response, auth }: HttpContext) {
    try {
      const user_id = auth.use('api').user!.id
      const { page = 1, limit = 20 } = request.only(['page', 'limit'])
      const notifications = await Notification.query()
        .where('user_id', user_id)
        .orderBy('created_at', 'desc')
        .paginate(page, limit)
      const unread_count = await Notification.query()
        .where('user_id', user_id)
        .where('is_read', false)
        .count('* as total')
      return response.ok(api_response().success({
        notifications,
        unread_count: Number(unread_count[0].$extras.total ?? 0),
      }))
    } catch (error) {
      return response.status(500).json(api_response().error(error.message))
    }
  }

  async markRead({ request, response, auth }: HttpContext) {
    try {
      const user_id = auth.use('api').user!.id
      const id = request.param('id')
      await Notification.query().where('id', id).where('user_id', user_id).update({ is_read: true })
      return response.ok(api_response().success(null, 'Notification marquée comme lue'))
    } catch (error) {
      return response.status(500).json(api_response().error(error.message))
    }
  }

  async markAllRead({ response, auth }: HttpContext) {
    try {
      const user_id = auth.use('api').user!.id
      await Notification.query().where('user_id', user_id).where('is_read', false).update({ is_read: true })
      return response.ok(api_response().success(null, 'Toutes les notifications marquées comme lues'))
    } catch (error) {
      return response.status(500).json(api_response().error(error.message))
    }
  }
}
