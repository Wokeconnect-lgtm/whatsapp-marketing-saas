
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MessageCircle, Search, RefreshCw } from "lucide-react";

type Conversation = {
  id: string;
  phone_number: string;
  status: string;
  last_message_at: string | null;
};

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function loadConversations() {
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

    const { data, error: conversationsError } = await supabase
      .from("conversations")
      .select("id, phone_number, status, last_message_at")
      .eq("organization_id", membership.organization_id)
      .order("last_message_at", { ascending: false });

    if (conversationsError) {
      setError("Impossible de charger les conversations.");
    } else {
      setConversations(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadConversations();
  }, []);

  const filteredConversations = conversations.filter((conversation) =>
    conversation.phone_number.includes(search.trim())
  );

  return (
    <main className="min-h-screen bg-[#f7f9ff] p-5 md:p-9">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0000ff]">
              Woke Connect
            </p>
            <h1 className="mt-1 text-3xl font-black text-slate-950">
              Conversations
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Retrouvez les échanges WhatsApp reçus par votre plateforme.
            </p>
          </div>

          <button
            onClick={loadConversations}
            className="flex items-center gap-2 rounded-xl border border-[#e5e9f5] bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:border-[#0000ff] hover:text-[#0000ff]"
          >
            <RefreshCw size={17} />
            Actualiser
          </button>
        </div>

        <div className="rounded-2xl border border-[#e8ebf5] bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">
                Toutes les conversations
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {conversations.length} conversation(s) enregistrée(s)
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#e8ebf5] px-3 py-2">
              <Search size={17} className="text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un numéro..."
                className="w-52 text-sm outline-none"
              />
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Chargement des conversations...
            </p>
          ) : error ? (
            <p className="py-12 text-center text-sm text-red-500">
              {error}
            </p>
          ) : filteredConversations.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eeeeff] text-[#0000ff]">
                <MessageCircle size={26} />
              </div>
              <p className="font-bold text-slate-800">
                Aucune conversation trouvée
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Les nouveaux échanges WhatsApp apparaîtront ici.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#edf0f8]">
              {filteredConversations.map((conversation) => (
                <Link
  href={`/conversations/${conversation.id}`}
  key={conversation.id}
  className="flex items-center gap-4 py-4 cursor-pointer hover:bg-[#f8faff] transition-colors"
>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eeeeff] text-[#0000ff]">
                    <MessageCircle size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">
                      +{conversation.phone_number}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Dernier échange :{" "}
                      {conversation.last_message_at
                        ? new Date(conversation.last_message_at).toLocaleString("fr-FR")
                        : "Date indisponible"}
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0000ff]">
                    {conversation.status === "open" ? "Ouverte" : conversation.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
