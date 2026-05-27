import { API_RESPONSE } from './types.js'

const response = () => {
  return {
    error: (message: string): API_RESPONSE<unknown> => {
      return {
        status: false,
        message,
      }
    },
    success: <T>(data: T, message?: string): API_RESPONSE<T> => {
      return {
        status: true,
        message,
        data,
      }
    },
  }
}

export default response
