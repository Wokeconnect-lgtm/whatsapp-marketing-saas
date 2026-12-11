
import { createHmac, timingSafeEqual } from "node:crypto";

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

    console.log("WHATSAPP_WEBHOOK_SUCCESS:", {
      object: body.object,
      entries: body.entry?.length ?? 0,
    });

    return Response.json({ success: true });
  } catch {
    console.error("WEBHOOK_ERROR: JSON invalide");
    return new Response("Invalid JSON", { status: 400 });
  }
}
