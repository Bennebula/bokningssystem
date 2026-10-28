import { Anthropic } from '@anthropic-ai/sdk'
import prisma from '@/lib/prisma'
import { getAvailableSlots } from '@/lib/availability'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

export async function handleChatbotRequest(tenantId: string, sessionId: string, userMessage: string) {
  // 1. Fetch conversation history to maintain context
  const conversation = await prisma.chatConversation.findUnique({
    where: { sessionId },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  })

  if (!conversation) throw new Error('Conversation not found')

  // 2. Load knowledge base and services
  const [knowledge, services] = await Promise.all([
    prisma.knowledgeEntry.findMany({ where: { tenantId } }),
    prisma.service.findMany({ where: { tenantId, isActive: true } }),
  ])

  const knowledgeText = knowledge.map(k => `${k.title}: ${k.content}`).join('\n')
  const servicesText = services.map(s => `${s.name} (ID: ${s.id}, ${s.durationMin} min)`).join(', ')

  // 3. Build message history for Claude
  const messages = conversation.messages.map(m => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }))
  messages.push({ role: 'user', content: userMessage })

  // 4. Call Claude with Tool Use
  const response = await anthropic.messages.create({
    model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20240620',
    max_tokens: 1024,
    system: `Du är en hjälpsam AI-assistent för ett företag.
    Svara ENDAST på svenska.
    Använd endast följande information:
    ${knowledgeText}
    Tjänster vi erbjuder: ${servicesText}

    Om information saknas, säg att du inte vet och erbjud att boka en tid.
    Hitta inte på priser eller garantier.

    Du kan boka tider åt kunden genom att använda verktygen.`,
    messages: messages,
    tools: [
      {
        name: 'get_slots',
        description: 'Hämtar lediga tider för en specifik tjänst.',
        input_schema: {
          type: 'object',
          properties: {
            serviceId: { type: 'string' },
            start: { type: 'string', description: 'ISO date' },
            end: { type: 'string', description: 'ISO date' },
          },
          required: ['serviceId', 'start', 'end'],
        },
      },
      {
        name: 'create_booking',
        description: 'Skapar en bokning efter att kunden bekräftat uppgifter.',
        input_schema: {
          type: 'object',
          properties: {
            serviceId: { type: 'string' },
            startTime: { type: 'string' },
            customerName: { type: 'string' },
            customerPhone: { type: 'string' },
            consentGiven: { type: 'boolean' },
          },
          required: ['serviceId', 'startTime', 'customerName', 'customerPhone', 'consentGiven'],
        },
      },
    ],
  })

  return response
}

/**
 * Executes a tool call requested by the AI
 */
export async function executeChatTool(tenantId: string, toolCall: any) {
  const { name, input } = toolCall

  if (name === 'get_slots') {
    const slots = await getAvailableSlots({
      tenantId,
      serviceId: input.serviceId,
      dateRange: { start: new Date(input.start), end: new Date(input.end) },
    }, prisma)

    return {
      tool_use_id: toolCall.id,
      content: `Lediga tider: ${slots.map(s => s.start.toLocaleString('sv-SE')).join(', ') || 'Inga lediga tider.'}`,
    }
  }

  if (name === 'create_booking') {
    // Direct call to prisma to create booking
    const booking = await prisma.booking.create({
      data: {
        tenantId,
        serviceId: input.serviceId,
        startTime: new Date(input.startTime),
        endTime: new Date(new Date(input.startTime).getTime() + 60 * 60000), // simplified duration
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        consentGiven: input.consentGiven,
        status: 'CONFIRMED',
      },
    })
    return {
      tool_use_id: toolCall.id,
      content: `Bokning bekräftad! Boknings-ID: ${booking.id}`,
    }
  }

  return { tool_use_id: toolCall.id, content: 'Error: Tool not found' }
}
