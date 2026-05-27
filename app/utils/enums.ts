/* eslint-disable @typescript-eslint/naming-convention */
export enum CONFIG {
  MANAGER_ROLE = 'manager',
}

export enum PERMISSION_ACTIONS {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  EXPORT = 'export',
  SALE = 'sale',
  PRINT = 'print',
  SHARE = 'share',
  SYNC = 'sync',
  APPROVED = 'approved',
  ALL = '*',
}

export enum APP_MODULE {
  USERS = 'users',
  CONFIGS = 'configs',
  PRODUCTS = 'products',
}

export enum E_TRANSACTION_TYPE {
  INPUT = 1,
  OUTPUT = -1,
}

export enum E_TRANSACTION_STATUS {
  PENDING = 0,
  APPROVED = 1,
  COMPLETED = 2,
  REJECTED = -1,
  CANCELLED = -2,
}

export enum E_TRANSACTION_ACTION {
  SELL = 'sell',
  TRANSFER = 'transfer',
  RECEIVE_TRANSFER = 'receive transfer',
  OTHER = 'autre',
  DISCOUNT_BALANCE = 'discount balance',
  RESTORED_BALANCE = 'restored balance',
  WITHDRAWAL = 'withdrawal',
  DEPOSIT = 'deposit',
  EXPENSE = 'expense',
}

/**
 * 20: sale
 */
export enum E_TRANSACTION_ITEM_TYPE {
  SALE = 20,
}

export enum E_SALE_STATUS {
  PENDING = 0,
  PAID = 1,
  CANCELLED = -1,
}
