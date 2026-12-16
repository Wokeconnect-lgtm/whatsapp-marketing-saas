
import { createHmac, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Vérification de la connexion entre Meta et Woke Connect
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (
    mode === "subscribe" &&
    token &&
    verifyToken &&
    token === verifyToken &&
    challenge
  ) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new Response("Forbidden", { status: 403 });
}

// Réception et vérification des événements WhatsApp
export async function POST(request: Request) {
  const appSecret = process.env.META_APP_SECRET;
  const signature = request.headers.get("x-hub-signature-256");

  if (!appSecret) {
    console.error("WEBHOOK_ERROR: META_APP_SECRET absent");
    return new Response("Unauthorized", { status: 401 });
  }

  if (!signature) {
    console.error("WEBHOOK_ERROR: Signature Meta absente");
    return new Response("Unauthorized", { status: 401 });
  }

  const rawBody = await request.text();

  const expectedSignature =
    "sha256=" +
    createHmac("sha256", appSecret)
      .update(rawBody)
      .digest("hex");

  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    console.error("WEBHOOK_ERROR: Signature Meta invalide");
    return new Response("Invalid signature", { status: 401 });
  }

  try {
    const body = JSON.parse(rawBody);

    if (body.object !== "whatsapp_business_account") {
      return Response.json({ success: true });
    }

    const entries = Array.isArray(body.entry) ? body.entry : [];

    for (const entry of entries) {
      const changes = Array.isArray(entry.changes)
        ? entry.changes
        : [];

      for (const change of changes) {
        const value = change.value;
        if (!value) continue;

        const phoneNumberId = value.metadata?.phone_number_id;
        const incomingMessages = Array.isArray(value.messages)
          ? value.messages
          : [];

        if (!phoneNumberId || incomingMessages.length === 0) {
          continue;
        }

        // Identifier l'organisation associée au numéro WhatsApp
        const { data: account, error: accountError } =
          await supabaseAdmin
            .from("whatsapp_accounts")
            .select("organization_id")
            .eq("phone_number_id", phoneNumberId)
            .single();

        if (accountError || !account) {
          console.error("WEBHOOK_ERROR: Compte WhatsApp introuvable", {
            phoneNumberId,
            error: accountError?.message,
          });
          throw new Error("Compte WhatsApp non associé");
        }

        for (const message of incomingMessages) {
          if (!message.from || !message.id) continue;

          const phoneNumber = message.from;
          const messageType = message.type || "unknown";

          // Extraire le texte si le message est textuel
          const messageBody =
            messageType === "text"
              ? message.text?.body ?? null
              : null;

          // Créer ou retrouver la conversation
          const { data: conversation, error: conversationError } =
            await supabaseAdmin
              .from("conversations")
              .upsert(
                {
                  organization_id: account.organization_id,
                  phone_number: phoneNumber,
                  last_message_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                {
                  onConflict: "organization_id,phone_number",
                }
              )
              .select("id")
              .single();

          if (conversationError || !conversation) {
            console.error(
              "WEBHOOK_ERROR: Création conversation impossible",
              conversationError
            );
            throw new Error("Erreur création conversation");
          }

          // Enregistrer le message sans créer de doublon
          const { error: messageError } = await supabaseAdmin
            .from("messages")
            .upsert(
              {
                conversation_id: conversation.id,
                whatsapp_message_id: message.id,
                direction: "inbound",
                message_type: messageType,
                body: messageBody,
                status: "received",
                raw_payload: message,
              },
              {
                onConflict: "whatsapp_message_id",
                ignoreDuplicates: true,
              }
            );

          if (messageError) {
            console.error(
              "WEBHOOK_ERROR: Enregistrement message impossible",
              messageError
            );
            throw new Error("Erreur enregistrement message");
          }

          console.log("WHATSAPP_MESSAGE_SAVED:", {
            phoneNumber,
            messageType,
            conversationId: conversation.id,
          });
        }
      }
    }

    console.log("WHATSAPP_WEBHOOK_SUCCESS:", {
      object: body.object,
      entries: entries.length,
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("WEBHOOK_ERROR:", error);

    return Response.json(
      { success: false },
      { status: 500 }
    );
  }
}
