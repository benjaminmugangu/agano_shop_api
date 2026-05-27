import { DateTime } from 'luxon'

export default class CashRegisterService {
  get_interval_data(start_at: string, end_at?: string) {
    const startAtDate = DateTime.fromISO(start_at)
    const endAtDate = DateTime.fromISO(end_at || DateTime.now().toFormat('yyyy-MM-dd'))
    return {
      start_at: startAtDate.toFormat('yyyy-MM-dd'),
      end_at: endAtDate.toFormat('yyyy-MM-dd'),
    }
  }

  verify_date(start_at: string, end_at?: string) {
    const startAtDate = DateTime.fromISO(start_at)
    const endAtDate = DateTime.fromISO(end_at || DateTime.now().toFormat('yyyy-MM-dd'))
    return startAtDate.isValid && endAtDate.isValid
  }
}
