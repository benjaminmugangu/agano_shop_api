import mail from '@adonisjs/mail/services/main'
import { SEND_EMAIL } from '#utils/types'
import env from '#start/env'

function renderCredentialsHtml(data: Record<string, any>): string {
  const year = new Date().getFullYear()
  const appLink = data.app_link || ''

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Vos identifiants — Agano Shop</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f4f5;padding:48px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;">

        <!-- LOGO / BRAND -->
        <tr>
          <td style="padding-bottom:24px;" align="center">
            <span style="font-size:15px;font-weight:700;color:#52525b;letter-spacing:0.5px;">AGANO SHOP</span>
          </td>
        </tr>

        <!-- CARD -->
        <tr>
          <td style="background:#ffffff;border-radius:12px;border:1px solid #e4e4e7;overflow:hidden;">

            <!-- TOP ACCENT -->
            <table width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr><td style="background:#18181b;height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
            </table>

            <!-- CARD BODY -->
            <table width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="padding:40px 44px 32px;">

                  <!-- Greeting -->
                  <p style="margin:0 0 6px;font-size:22px;font-weight:700;color:#18181b;line-height:1.3;">Bienvenue, ${data.full_name}</p>
                  <p style="margin:0 0 32px;font-size:14px;color:#71717a;line-height:1.6;">Votre compte Agano Shop est prêt. Voici vos identifiants de connexion.</p>

                  <!-- Divider -->
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:28px;">
                    <tr><td style="border-top:1px solid #f0f0f0;font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>

                  <!-- Email row -->
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;">
                    <tr>
                      <td style="width:50%;vertical-align:top;">
                        <p style="margin:0 0 4px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.8px;color:#a1a1aa;">Adresse e-mail</p>
                        <p style="margin:0;font-size:14px;font-weight:600;color:#18181b;">${data.user_email}</p>
                      </td>
                    </tr>
                  </table>

                  <!-- Password row -->
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:32px;">
                    <tr>
                      <td style="vertical-align:top;">
                        <p style="margin:0 0 8px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.8px;color:#a1a1aa;">Mot de passe temporaire</p>
                        <table cellpadding="0" cellspacing="0" border="0">
                          <tr>
                            <td style="background:#f4f4f5;border:1px solid #e4e4e7;border-radius:8px;padding:10px 20px;">
                              <span style="font-family:'Courier New',Courier,monospace;font-size:20px;font-weight:700;color:#18181b;letter-spacing:4px;">${data.user_password}</span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>

                  <!-- CTA -->
                  ${appLink ? `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:32px;">
                    <tr><td>
                      <a href="${appLink}" style="display:inline-block;background:#18181b;color:#ffffff;font-size:14px;font-weight:600;padding:13px 32px;border-radius:8px;text-decoration:none;letter-spacing:0.1px;">Se connecter</a>
                    </td></tr>
                  </table>` : ''}

                  <!-- Divider -->
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:24px;">
                    <tr><td style="border-top:1px solid #f0f0f0;font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>

                  <!-- Note -->
                  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;">
                    <tr>
                      <td style="padding:14px 18px;">
                        <p style="margin:0;font-size:13px;color:#52525b;line-height:1.6;">
                          Changez votre mot de passe dès votre première connexion via
                          <strong style="color:#18181b;">Profil → Sécurité</strong>.
                        </p>
                      </td>
                    </tr>
                  </table>

                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- FOOTER -->
        <tr>
          <td style="padding:28px 0 0;" align="center">
            <p style="margin:0 0 6px;font-size:12px;color:#a1a1aa;">
              Cet e-mail a été envoyé automatiquement — merci de ne pas y répondre.
            </p>
            <p style="margin:0;font-size:12px;color:#a1a1aa;">
              © ${year} Agano Shop &middot;
              <a href="https://benflux-corp.com" style="color:#a1a1aa;text-decoration:underline;">Benflux Corp</a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>

</body>
</html>`
}

export default class SendService {
  async email<K>(payload: SEND_EMAIL<K>) {
    const from_email = env.get('SMTP_FROM_EMAIL') || env.get('SMTP_USER') || env.get('SMTP_USERNAME') || ''
    const from_name = env.get('SMTP_FROM_NAME') || 'Benflux'

    const host = env.get('SMTP_HOST')
    const port = env.get('SMTP_PORT')
    const user = env.get('SMTP_USER') || env.get('SMTP_USERNAME')
    console.log(`[MAIL] from=${from_email} to=${payload.to} host=${host}:${port} user=${user}`)
    const data = payload.data as Record<string, any>
    const html = renderCredentialsHtml(data)
    await mail.send((message) => {
      message
        .to(payload.to)
        .from(from_email, from_name)
        .subject('Vos identifiants de connexion — Agano Shop')
        .html(html)
    })
    console.log(`[MAIL] ✓ Sent to ${payload.to}`)
  }
}
