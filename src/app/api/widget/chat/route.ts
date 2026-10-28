import { NextResponse } from 'next/server'
import { handleChatbotRequest, executeChatTool } from '@/lib/ai/chatbot'
import prisma from '@/lib/prisma'

export async function POST(req: Request) {
  try {
    const { tenantId, sessionId, message } = await req.json()

    if (!tenantId || !sessionId || !message) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
    }

    // Log the user message
    await prisma.chatMessage.create({
      data: {
        conversationId: (await prisma.chatConversation.findUnique({ where: { sessionId } }))!.id,
        role: 'user',
        content: message,
      },
    })

    let response = await handleChatbotRequest(tenantId, sessionId, message)

    // Handle tool-use loop
    while (response.stop_reason === 'tool_use') {
      const toolUse = response.content.find(c => c.type === 'tool_use')
      if (!toolUse) break

      const toolResult = await executeChatTool(tenantId, toolUse)

      // Log tool result
      await prisma.chatMessage.create({
        data: {
          conversationId: (await prisma.chatConversation.findUnique({ where: { sessionId } }))!.id,
          role: 'user', // Tool results are passed back as user/system context
          content: `Tool result: ${toolResult.content}`,
        },
      })

      // Call Claude again with the tool result
      response = await handleChatbotRequest(tenantId, sessionId, `Tool result: ${toolResult.content}`)
    }

    // Log the final assistant response
    const finalContent = response.content.find(c => c.type === 'text')
    if (finalContent) {
      await prisma.chatMessage.create({
        data: {
          conversationId: (await prisma.chatConversation.findUnique({ where: { sessionId } }))!.id,
          role: 'assistant',
          content: (finalContent as any).text,
        },
      })
    }

    return NextResponse.json({
      text: finalContent ? (finalContent as any).text : 'Jag kunde inte generera ett svar.',
    })
  } catch (error: any) {
    console.error('[CHATBOT_ERROR]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
