/* eslint-disable @typescript-eslint/naming-convention */
import { ROLE_PERMISSION_INPUT, ROLE_PERMISSION_OUTPUT } from '#utils/types'
import { LucidModel, LucidRow } from '@adonisjs/lucid/types/model'
import { RawQuery } from '@adonisjs/lucid/types/querybuilder'
import { PERMISSION_ACTIONS } from '#utils/enums'
import Incrementor from '#models/incrementor'
import Permission from '#models/permission'
import { DateTime } from 'luxon'

export default class UtilsService {
  async register_model(model: LucidModel, input: Record<string, any>) {
    return await model.create(input)
  }

  /**
   *
   * @param input
   * @returns
   */
  async is_exist(input: IS_EXIST): Promise<LucidRow | null> {
    //
    const query = input.model.query()
    input.conditions.map((item) => {
      query.where(item.column, item.operator, item.value)
    })

    //
    const result = await query.first()
    return result
  }

  //
  filtered_permissions(input_permissions: ROLE_PERMISSION_INPUT[]): ROLE_PERMISSION_INPUT[] {
    return input_permissions.map(({ module, actions }) => {
      if (actions.includes(PERMISSION_ACTIONS.ALL)) {
        return {
          module,
          actions: [PERMISSION_ACTIONS.ALL], // on garde uniquement '*'
        }
      }
      return { module, actions } // on garde les actions telles quelles
    })
  }

  //
  async get_permissions_ids(
    input_permissions: ROLE_PERMISSION_INPUT[]
  ): Promise<ROLE_PERMISSION_OUTPUT[]> {
    //
    const permission_query = Permission.query()
    input_permissions.map(({ module, actions }) => {
      permission_query.orWhere('module', module).whereIn('action', actions)
    })

    //
    const inputs: ROLE_PERMISSION_OUTPUT[] = []
    const permissions_find = await permission_query.select('id', 'action')

    permissions_find.map((permission) => {
      inputs.push({
        id: permission.id,
        path: permission.path,
        action: permission.action,
      })
    })

    return inputs
  }

  //
  apply_nested_preloads(query: any, relations: string[]) {
    const preloadMap: Record<string, string[]> = {}

    // Organiser les relations par niveau
    relations.forEach((relation) => {
      const [topLevel, ...nested] = relation.split('.')
      if (!preloadMap[topLevel]) {
        preloadMap[topLevel] = []
      }
      if (nested.length) {
        preloadMap[topLevel].push(nested.join('.'))
      }
    })

    // Appliquer les préchargements
    Object.entries(preloadMap).forEach(([relation, nestedRelations]) => {
      if (nestedRelations.length) {
        query.preload(relation, (nestedQuery: any) => {
          this.apply_nested_preloads(nestedQuery, nestedRelations)
        })
      } else {
        query.preload(relation)
      }
    })
  }

  /**
   * Envoie un e-mail via SMTP et vérifie les identifiants SMTP.
   */
  async send_email_with_smtp(to: string): Promise<void> {
    // const transporter = nodemailer.createTransport({
    //   host: 'mtp.lws-mail.com', // ex: smtp.gmail.com
    //   port: 587, // ou 465 pour SSL
    //   secure: false, // true si port 465
    //   auth: {
    //     user: 'info@aganoshop.com',
    //     pass: 'rP9-vuNw3ZY!tyD',
    //   },
    // })

    try {
      console.log('send_email_with_smtp', to)
      // Vérifie les identifiants et la connexion
      // await transporter.verify()
      // console.log('✅ Connexion SMTP réussie. Identifiants valides.')

      // // Envoie un e-mail test
      // const info = await transporter.sendMail({
      //   from: '"Nom Expéditeur" <' + env.get('SMTP_USERNAME') + '>',
      //   to,
      //   subject: 'Test SMTP',
      //   text: 'Ceci est un test SMTP envoyé depuis TypeScript.',
      // })

      // console.log('✉️ E-mail envoyé avec succès :', info.messageId)
    } catch (error) {
      console.error('❌ Erreur SMTP ou identifiants incorrects :', error)
    }
  }

  //
  number(length: number = 6): number {
    if (length < 1) return 0
    const min = 10 ** (length - 1)
    const max = 10 ** length - 1
    return Math.floor(Math.random() * (max - min + 1)) + min
  }

  get_zero_number(length: number = 6): string {
    const prefix = '0'.repeat(length)
    return `${prefix}`
  }

  //
  /**
   *
   * @param type
   * @returns
   * 0: sale
   * 1: user
   */
  async generate_ref_code(type: 0 | 1): Promise<string> {
    const get_ref = await Incrementor.firstOrCreate(
      {
        type,
      },
      {
        type,
        value: 0,
      }
    )

    const lastIdRaw = get_ref.value
    const lastId = Number.isFinite(lastIdRaw)
      ? lastIdRaw
      : Number.parseInt(String(lastIdRaw), 10) || 0

    const lastUpdateDate = get_ref.updatedAt?.isValid
      ? get_ref.updatedAt
      : DateTime.now().minus({ years: 1 })

    const { id, nextLastId } = this.generate_id_by_last_update_date(lastUpdateDate, lastId)

    // Persist incrementor update immediately to avoid duplicated refs
    get_ref.value = nextLastId
    await get_ref.save()

    return `${id}`
  }

  //
  // number_increment = [2, 3, 4, 5]
  generate_id_by_last_update_date(
    lastUpdateDate: DateTime,
    lastId: number
  ): { id: string; nextLastId: number } {
    const now = DateTime.now()

    const safeLastId = Number.isFinite(lastId) ? lastId : 0
    const safeLastUpdateYear = lastUpdateDate?.isValid ? lastUpdateDate.year : now.year - 1

    const nextLastId = now.year !== safeLastUpdateYear ? 0 : safeLastId + 1

    const nextLastIdStr = String(nextLastId)
    const prefixLength = Math.max(0, 5 - nextLastIdStr.length)
    const prefix = this.get_zero_number(prefixLength)

    const rawId = `AGVP-${now.year}${prefix}${nextLastIdStr}`
    const id = rawId

    return { id, nextLastId }
  }
}

type IS_EXIST = {
  model: LucidModel
  conditions: Array<{
    column: string | RawQuery
    operator: '==' | '!=' | '>' | '<'
    value: string | number
  }>
}

const utils_service = new UtilsService()

export { utils_service }
