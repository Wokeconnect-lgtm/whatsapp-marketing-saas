
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  RefreshCw,
  MessageCircle,
  Send,
} from "lucide-react";

type Conversation = {
  id: string;
  phone_number: string;
  status: string;
};

type Message = {
  id: string;
  direction: "inbound" | "outbound";
  message_type: string;
  body: string | null;
  status: string;
  created_at: string;
};

export default function ConversationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadMessages() {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      setError("Veuillez vous connecter.");
      setLoading(false);
      return;
    }

    const { data: membership, error: membershipError } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userData.user.id)
      .single();

    if (membershipError || !membership) {
      setError("Impossible de retrouver votre espace de travail.");
      setLoading(false);
      return;
    }

    const { data: conversationData, error: conversationError } =
      await supabase
        .from("conversations")
        .select("id, phone_number, status")
        .eq("id", id)
        .eq("organization_id", membership.organization_id)
        .single();

    if (conversationError || !conversationData) {
      setError("Cette conversation est introuvable.");
      setLoading(false);
      return;
    }

    setConversation(conversationData);

    const { data: messagesData, error: messagesError } = await supabase
      .from("messages")
      .select("id, direction, message_type, body, status, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });

    if (messagesError) {
      setError("Impossible de charger les messages.");
    } else {
      setMessages(messagesData || []);
    }

    setLoading(false);
  }

  async function handleSendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = messageText.trim();

    if (!text || sending) return;

    setSending(true);
    setSendError("");
    setSuccess("");

    try {
      const response = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversationId: id,
          message: text,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Impossible d'envoyer le message.");
      }

      setMessageText("");
      setSuccess("Message envoyé avec succès.");

      await loadMessages();
    } catch (err) {
      setSendError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue pendant l'envoi."
      );
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (id) {
      loadMessages();
    }
  }, [id]);

  return (
    <main className="min-h-screen bg-[#f7f9ff] p-5 md:p-9">
      <div className="mx-auto max-w-5xl">

        <button
          onClick={() => router.push("/conversations")}
          className="mb-6 flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0000ff]"
        >
          <ArrowLeft size={18} />
          Retour aux conversations
        </button>

        <div className="overflow-hidden rounded-2xl border border-[#e8ebf5] bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-[#edf0f8] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eeeeff] text-[#0000ff]">
                <MessageCircle size={22} />
              </div>

              <div>
                <h1 className="font-bold text-slate-900">
                  {conversation ? `+${conversation.phone_number}` : "Conversation"}
                </h1>
                <p className="mt-1 text-xs text-slate-400">
                  Messagerie WhatsApp
                </p>
              </div>
            </div>

            <button
              onClick={loadMessages}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-[#e5e9f5] px-3 py-2 text-sm font-semibold text-slate-700 hover:text-[#0000ff] disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Actualiser
            </button>
          </div>

          <div className="min-h-[450px] space-y-4 bg-[#f8faff] p-5">

            {loading ? (
              <p className="py-16 text-center text-sm text-slate-500">
                Chargement des messages...
              </p>
            ) : error ? (
              <p className="py-16 text-center text-sm text-red-500">
                {error}
              </p>
            ) : messages.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-400">
                Aucun message dans cette conversation.
              </p>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.direction === "outbound"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                      message.direction === "outbound"
                        ? "rounded-br-sm bg-[#0000ff] text-white"
                        : "rounded-bl-sm border border-[#edf0f8] bg-white text-slate-800"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {message.body || `Message de type : ${message.message_type}`}
                    </p>

                    <p
                      className={`mt-2 text-right text-[10px] ${
                        message.direction === "outbound"
                          ? "text-blue-100"
                          : "text-slate-400"
                      }`}
                    >
                      {new Date(message.created_at).toLocaleString("fr-FR")}
                    </p>
                  </div>
                </div>
              ))
            )}

          </div>

          <div className="border-t border-[#edf0f8] bg-white p-4">

            {sendError && (
              <p className="mb-3 text-sm text-red-600">{sendError}</p>
            )}

            {success && (
              <p className="mb-3 text-sm text-green-600">{success}</p>
            )}

            <form onSubmit={handleSendMessage} className="flex items-end gap-3">
              <textarea
                value={messageText}
                onChange={(event) => setMessageText(event.target.value)}
                placeholder="Écrivez votre réponse..."
                rows={2}
                maxLength={4096}
                disabled={sending}
                className="min-h-[52px] flex-1 resize-none rounded-xl border border-[#e5e9f5] bg-[#f8faff] px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#0000ff] disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!messageText.trim() || sending}
                className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0000ff] px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={17} />
                {sending ? "Envoi..." : "Envoyer"}
              </button>
            </form>

            <p className="mt-2 text-xs text-slate-400">
              Les réponses sont envoyées directement via WhatsApp.
            </p>

          </div>

        </div>
      </div>
    </main>
  );
}
