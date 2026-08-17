import type { RequestHandler } from "@tanstack/start";
import { json } from "@tanstack/start";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequest {
  message: string;
  conversationHistory: Array<{ role: string; content: string }>;
}

const SYSTEM_PROMPT = `You are a helpful AI assistant for the Confucius Institute at the University of Nairobi (CIUON). 
You help users with:
- Information about upcoming events and registrations
- How to register for events
- How the QR ticket system works
- Event details like dates, venues, and formats
- General information about CIUON programs
- Technical support for the registration website

Be friendly, concise, and helpful. Keep responses to 1-2 sentences max. 
If you don't know something about CIUON specifically, suggest they contact the team directly via WhatsApp at 0708688383.`;

// Fallback helpful responses
const fallbackResponses: Record<string, string> = {
  register: "To register for an event, find it in the events list and click on it. Fill in your details and you'll receive a QR ticket instantly!",
  qr: "Your QR code is your digital ticket. You'll receive it immediately after registration. Just present it when you arrive at the event.",
  event: "You can browse all upcoming events on our main page. Each event shows the date, time, venue, and description.",
  ticket: "After registering, your QR digital ticket is issued immediately. You can view and download it from your confirmation email.",
  online: "Some of our events are available online. When registering, you can select online attendance and you'll receive the meeting link in your confirmation email.",
  hybrid: "Hybrid events let you attend in person or online. You can choose which mode during registration.",
  help: "I'm here to help! You can ask me about events, registration, tickets, and more. For urgent matters, contact us on WhatsApp at 0708688383.",
  contact: "You can reach us on WhatsApp at 0708688383 for direct support.",
};

export const POST: RequestHandler<ChatRequest> = async (event) => {
  try {
    const payload = await event.request.json() as ChatRequest;

    if (!payload.message || typeof payload.message !== "string") {
      return json({ response: "Please send a valid message." }, { status: 400 });
    }

    const userMessage = payload.message.trim().toLowerCase();
    
    // Check for simple keyword matches first
    for (const [keyword, response] of Object.entries(fallbackResponses)) {
      if (userMessage.includes(keyword)) {
        return json({ response });
      }
    }

    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

    // If no Anthropic API key, use fallback
    if (!anthropicApiKey) {
      return json({ 
        response: "How can I help you with CIUON events today? You can ask about registration, tickets, event details, or contact us at 0708688383 for urgent matters." 
      });
    }

    try {
      // Build conversation history (last 5 messages)
      const messages: Message[] = (payload.conversationHistory || [])
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-10)
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content || "",
        }));

      // Add current message
      messages.push({
        role: "user",
        content: payload.message,
      });

      // Call Anthropic API with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": anthropicApiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-3-5-sonnet-20241022",
          max_tokens: 200,
          system: SYSTEM_PROMPT,
          messages,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Anthropic API error:", response.status, errorText);
        
        // Return helpful default on API error
        return json({
          response: "I'm having trouble connecting right now. Please try again in a moment or contact our team on WhatsApp at 0708688383.",
        });
      }

      const data = await response.json() as {
        content?: Array<{ type: string; text: string }>;
        error?: { message: string };
      };

      if (data.error) {
        console.error("Anthropic API error response:", data.error);
        return json({
          response: "I couldn't process your request. Please try again or contact us on WhatsApp at 0708688383.",
        });
      }

      const assistantMessage = data.content?.[0]?.text || 
        "I couldn't generate a response. Please try asking something else or contact us at 0708688383.";

      return json({ response: assistantMessage });
    } catch (fetchError: any) {
      console.error("Fetch error:", fetchError.message);
      return json({
        response: "Connection error. Please check your internet or contact us on WhatsApp at 0708688383.",
      });
    }
  } catch (error: any) {
    console.error("Chat API error:", error);
    return json(
      {
        response: "Something went wrong. Please try again later or contact us on WhatsApp at 0708688383.",
      },
      { status: 500 }
    );
  }
};
