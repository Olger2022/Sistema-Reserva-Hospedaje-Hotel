import { getSettingValue } from "@/lib/settings";

export async function sendWhatsAppCloudMessage(params: {
  toPhone: string;
  text: string;
  templateCode?: string;
}): Promise<{ sent: boolean; mode: "CLOUD_API" | "DEV_FALLBACK"; messageId?: string }> {
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const officialNumber = await getSettingValue("hotel_whatsapp");

  const cleanRecipient = params.toPhone.replace(/[^\d]/g, "");

  if (!token || !phoneId) {
    console.info(
      `[WHATSAPP DEV FALLBACK] From: ${officialNumber} -> To: +${cleanRecipient} | Msg: ${params.text}`
    );
    return {
      sent: true,
      mode: "DEV_FALLBACK",
      messageId: `wa_dev_${Date.now()}`,
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${phoneId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: cleanRecipient,
          type: "text",
          text: { body: params.text },
        }),
      }
    );

    if (!res.ok) {
      console.error("[WhatsApp Cloud API Error]", await res.text());
      return { sent: false, mode: "CLOUD_API" };
    }

    const data = await res.json();
    return {
      sent: true,
      mode: "CLOUD_API",
      messageId: data.messages?.[0]?.id,
    };
  } catch (err) {
    console.error("[WhatsApp Fetch Error]", err);
    return { sent: false, mode: "CLOUD_API" };
  }
}
