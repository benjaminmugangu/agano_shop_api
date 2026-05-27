import {
  E_TRANSACTION_ACTION,
  E_TRANSACTION_STATUS,
  E_TRANSACTION_TYPE,
  PERMISSION_ACTIONS,
} from './enums.js'

/* eslint-disable @typescript-eslint/naming-convention */
export type SENDER =
  | {
      type: 'email'
      payload: SEND_EMAIL<unknown>
    }
  | {
      type: 'sms'
      payload: SEND_SMS
    }

export type ROBOT_SYSTEM = {
  callback: () => void
}

export type SEND_EMAIL<T> = {
  to: string
  template: string
  data: T
}

export type SEND_SMS = {
  to: string
  message: string
}

export type API_RESPONSE<T> = ERROR_RESPONSE | SUCCESS_RESPONSE<T>

type ERROR_RESPONSE = {
  status: false
  message: string
}
type SUCCESS_RESPONSE<T> = {
  status: true
  data: T
  message?: string
}

export type ROLE_PERMISSION = {
  roleId: string
  permissionId: string
}

export type ROLE_PERMISSION_INPUT = {
  module: string
  actions: PERMISSION_ACTIONS[]
}

export type ROLE_PERMISSION_OUTPUT = {
  id: string
  path: string
  action: PERMISSION_ACTIONS
}

export type GROUPED_PERMISSIONS = {
  [module: string]: ROLE_PERMISSION_OUTPUT[]
}

export type GROUPED_ROLE_PERMISSIONS = {
  module: string
  path: string
  actions: string[]
}

export type SPECIAL_PERMISSION = {
  userId: string
  permissionId: string
}

export type T_SUPPLIER_INFO = {
  name?: string
  phone_number?: string
  email?: string
  address?: string
}

export type T_SUPPLY_DETAILS_FORMAT = {
  main_stock_id: string
  qt: number
  price: number
}

export type T_MAIN_STOCK_SUPPLY_DETAILS_FORMAT = {
  mainStockId: string
  qt: number
  price: number
}

export type T_SUPPLY_DETAILS = {
  product_id: string
  qt: number
}

export type T_RESPONSE_SUPPLY_DETAILS = {
  productId: string
  qt: number
}

export type T_SUPPLY_PAYLOAD = {
  mix_input: Array<T_USER_STOCK_INPUT>
  provider_inputs: Array<T_USER_STOCK_INPUT | T_MANAGER_PROVIDER>
}

// type mix input
export type T_USER_STOCK_INPUT = {
  productId: string
  qt: number
  userId?: string
}

export type T_MANAGER_PROVIDER = {
  productId: string
  qt: number
}

export type T_SALE_DETAILS = {
  product_id: string
  qt: number
  price: number
  discount?: number
}

export type T_SALE_DETAILS_INPUT = {
  productId: string
  qt: number
  price: number
  discount?: number
}

export type T_SALE_DETAILS_PRICE = {
  product_id: string
  qt: number
  price: number
  discount: number
}

export type T_VERIFY_PRODUCT_STOCK = {
  status: boolean
  data: T_SALE_DETAILS_INPUT[] | null
  message?: string
}

export type T_PROCESS_RESULT = {
  status: boolean
  total_paid?: number
  message: string
}

//2.
export type T_SALE_PAYMENT = {
  id: string
  order_id: string
  is_admin: boolean
}

export type T_WALLET_ORDER = {
  id: string
  is_admin: boolean
}

export type T_TRANSACTION = {
  issuer_id: string
  beneficiary_id?: string
  type: E_TRANSACTION_TYPE
  amount: number
  action: E_TRANSACTION_ACTION
  item_type?: number
  item_id?: string
  comment?: string
  status: E_TRANSACTION_STATUS
  of: 'user' | 'manager'
}
