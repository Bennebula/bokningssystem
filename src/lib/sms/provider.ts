export interface SmsOptions {
  to: string
  message: string
  tenantId: string
  bookingId?: string
  type: 'CONFIRMATION' | 'REMINDER' | 'CANCELLATION' | 'RESCHEDULE'
}

export interface SmsResponse {
  success: boolean
  providerId?: string
  error?: string
}

export interface SmsProvider {
  sendSms(options: SmsOptions): Promise<SmsResponse>
}

/**
 * Dev provider that logs to console
 */
export class ConsoleSmsProvider implements SmsProvider {
  async sendSms(options: SmsOptions): Promise<SmsResponse> {
    console.log(`[SMS DEV] To: ${options.to} | Type: ${options.type} | Msg: ${options.message}`)
    return { success: true, providerId: 'dev-console-id' }
  }
}

/**
 * Production provider for 46elks
 */
export class FortySixElksProvider implements SmsProvider {
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async sendSms(options: SmsOptions): Promise<SmsResponse> {
    try {
      const response = await fetch('https://api.46elks.com/sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify({
          to: options.to,
          text: options.message,
        }),
      })

      if (!response.ok) throw new Error(`46elks API error: ${response.statusText}`)

      const data = await response.json()
      return { success: true, providerId: data.id }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }
}

/**
 * Factory to get the active provider based on environment
 */
export function getSmsProvider(): SmsProvider {
  if (process.env.NODE_ENV === 'production' && process.env.FOURSIXELKS_API_KEY) {
    return new FortySixElksProvider(process.env.FOURSIXELKS_API_KEY)
  }
  return new ConsoleSmsProvider()
}
