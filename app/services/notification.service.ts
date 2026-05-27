import Notification from '#models/notification'
import User from '#models/user'

export default class NotificationService {
  /**
   * Create a notification for a specific user
   */
  static async notify(data: {
    user_id: string
    type: string
    title: string
    message: string
    reference_id?: string
  }) {
    try {
      await Notification.create(data)
    } catch (e) {
      console.error('NotificationService.notify error:', e)
    }
  }

  /**
   * Create notifications for all users with a specific role name
   */
  static async notifyRole(role_name: string, data: {
    type: string
    title: string
    message: string
    reference_id?: string
  }) {
    try {
      const users = await User.query()
        .whereHas('role', (q) => q.where('name', role_name))
        .select(['id'])
      await Promise.all(
        users.map((u) => Notification.create({ user_id: u.id, ...data }))
      )
    } catch (e) {
      console.error('NotificationService.notifyRole error:', e)
    }
  }
}
