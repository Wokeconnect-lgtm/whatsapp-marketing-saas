
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // Vérifier que l'utilisateur est connecté
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Vous devez être connecté." },
        { status: 401 }
      );
    }

    // Récupérer les données du message
    const { conversationId, message } = await request.json();

    if (
      typeof conversationId !== "string" ||
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 4096
    ) {
      return NextResponse.json(
        { error: "Informations du message invalides." },
        { status: 400 }
      );
    }

    // Vérifier l'appartenance de l'utilisateur à une organisation
    const { data: membership, error: membershipError } =
      await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .single();

    if (membershipError || !membership) {
      return NextResponse.json(
        { error: "Organisation introuvable." },
        { status: 403 }
      );
    }

    // Vérifier que la conversation appartient à cette organisation
    const { data: conversation, error: conversationError } =
      await supabaseAdmin
        .from("conversations")
        .select("id, phone_number")
        .eq("id", conversationId)
        .eq("organization_id", membership.organization_id)
        .single();

    if (conversationError || !conversation) {
      return NextResponse.json(
        { error: "Conversation introuvable." },
        { status: 404 }
      );
    }

    // Récupérer le numéro WhatsApp de l'organisation
    const { data: account, error: accountError } =
      await supabaseAdmin
        .from("whatsapp_accounts")
        .select("phone_number_id")
        .eq("organization_id", membership.organization_id)
        .single();

    if (accountError || !account) {
      return NextResponse.json(
        { error: "Compte WhatsApp introuvable." },
        { status: 404 }
      );
    }

    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

    if (!accessToken) {
      return NextResponse.json(
        { error: "Configuration WhatsApp manquante." },
        { status: 500 }
      );
    }

    const phoneNumber = conversation.phone_number.replace(/\D/g, "");

    // Envoyer le message à Meta
    const metaResponse = await fetch(
      `https://graph.facebook.com/v27.0/${account.phone_number_id}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: phoneNumber,
          type: "text",
          text: {
            preview_url: false,
            body: message.trim(),
          },
        }),
      }
    );

    const metaResult = await metaResponse.json();

    if (!metaResponse.ok) {
      console.error("WHATSAPP_SEND_ERROR:", metaResult);

      return NextResponse.json(
        {
          error:
            metaResult.error?.message ||
            "Meta n'a pas pu envoyer le message.",
        },
        { status: 502 }
      );
    }

    const whatsappMessageId = metaResult.messages?.[0]?.id;

    if (!whatsappMessageId) {
      throw new Error("Identifiant du message envoyé introuvable.");
    }

    // Enregistrer le message envoyé dans Supabase
    const { error: saveError } = await supabaseAdmin
      .from("messages")
      .insert({
        conversation_id: conversation.id,
        whatsapp_message_id: whatsappMessageId,
        direction: "outbound",
        message_type: "text",
        body: message.trim(),
        status: "sent",
        raw_payload: metaResult,
      });

    if (saveError) {
      console.error("WHATSAPP_SAVE_ERROR:", saveError);

      return NextResponse.json(
        { error: "Message envoyé, mais son enregistrement a échoué." },
        { status: 500 }
      );
    }

    await supabaseAdmin
      .from("conversations")
      .update({
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", conversation.id);

    return NextResponse.json({
      success: true,
      message: "Message envoyé avec succès.",
    });
  } catch (error) {
    console.error("WHATSAPP_SEND_ROUTE_ERROR:", error);

    return NextResponse.json(
      { error: "Une erreur est survenue lors de l'envoi." },
      { status: 500 }
    );
  }
}

