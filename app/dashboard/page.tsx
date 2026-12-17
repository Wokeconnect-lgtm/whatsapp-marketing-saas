
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowUpRight,
  Contact,
  MessageCircle,
  Send,
  Settings,
  ChartNoAxesCombined,
  Users,
  LayoutDashboard,
  LogOut,
  CheckCircle2,
  Clock3,
} from "lucide-react";

const menu = [
  { label: "Vue d’ensemble", icon: LayoutDashboard, active: true },
  { label: "Contacts", icon: Contact, href: "/contacts" },
  { label: "Campagnes", icon: Send },
{ label: "Conversations", icon: MessageCircle, href: "/conversations" },
  { label: "Statistiques", icon: ChartNoAxesCombined },
  { label: "Équipe", icon: Users },
  { label: "Paramètres", icon: Settings },
];

export default function DashboardPage() {
  const router = useRouter();

  const [userEmail, setUserEmail] = useState("");
  const [contactsCount, setContactsCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setUserEmail(data.user.email || "");

      const { data: membership, error: membershipError } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", data.user.id)
        .single();

      if (!membershipError && membership) {
        const { count, error: contactsError } = await supabase
          .from("contacts")
          .select("*", { count: "exact", head: true })
          .eq("organization_id", membership.organization_id);

        if (!contactsError) {
          setContactsCount(count ?? 0);
        }
      }

      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function handleLogout() {
    setSigningOut(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setSigningOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f9ff]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#e5e9ff] border-t-[#0000ff]" />
          <p className="font-semibold text-slate-600">
            Préparation de votre espace...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f9ff] md:flex">
      {/* Barre latérale */}
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col border-r border-[#e8ebf5] bg-white px-5 py-6 md:flex">
        <Link href="/" className="flex items-center gap-3 px-2 py-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0000ff] text-xl font-black text-white shadow-lg shadow-blue-200">
            W
          </span>

          <span className="text-lg font-black tracking-tight text-slate-950">
            Woke <span className="text-[#0000ff]">Connect</span>
          </span>
        </Link>

        <div className="mb-4 mt-12 px-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Espace de travail
          </p>
        </div>

        <nav className="space-y-1.5">
          {menu.map(({ label, icon: Icon, active, href }) => {
            const classes = `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all ${
              active
                ? "bg-[#0000ff] text-white shadow-lg shadow-blue-200"
                : "text-slate-500 hover:bg-[#f1f3ff] hover:text-[#0000ff]"
            }`;

            if (href) {
              return (
                <Link key={label} href={href} className={classes}>
                  <Icon size={19} />
                  {label}
                </Link>
              );
            }

            return (
              <div key={label} className={classes}>
                <Icon size={19} />
                {label}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-[#e8ebff] bg-[#f7f8ff] p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#0000ff]" />
            <span className="text-xs font-bold text-slate-700">
              Woke Connect
            </span>
          </div>
          <p className="text-xs leading-5 text-slate-400">
            Votre espace professionnel de communication.
          </p>
          <p className="mt-3 text-[10px] font-semibold text-slate-400">
            VERSION INITIALE
          </p>
        </div>
      </aside>

      {/* Contenu principal */}
      <section className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e8ebf5] bg-white px-6 py-5 md:px-9">
          <div>
            <p className="text-xs font-semibold text-slate-400">
              Espace de travail
            </p>
            <h1 className="mt-1 text-xl font-black tracking-tight text-slate-950">
              Vue d’ensemble
            </h1>
            <p className="mt-1 text-xs text-slate-400">{userEmail}</p>
          </div>

          <button
            onClick={handleLogout}
            disabled={signingOut}
            className="flex items-center gap-2 rounded-xl border border-[#e5e9f5] bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-[#0000ff] hover:text-[#0000ff] disabled:opacity-50"
          >
            <LogOut size={16} />
            {signingOut ? "Déconnexion..." : "Déconnexion"}
          </button>
        </header>

        <div className="p-5 md:p-9">
          {/* Bienvenue */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-semibold text-[#0000ff]">
                Votre espace professionnel
              </p>
              <h2 className="text-2xl font-black tracking-tight text-slate-950 md:text-3xl">
                Bonjour et bienvenue !
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Pilotez vos contacts et préparez vos campagnes depuis un seul
                espace.
              </p>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-[#dfe3ff] bg-white px-4 py-2 text-xs font-bold text-[#0000ff]">
              <span className="h-2 w-2 rounded-full bg-[#0000ff]" />
              Espace actif
            </span>
          </div>

          {/* Indicateurs */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-[#e8ebf5] bg-white p-5 shadow-sm shadow-slate-100 transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">
                  Contacts
                </p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eeeeff] text-[#0000ff]">
                  <Contact size={20} />
                </span>
              </div>
              <p className="mt-5 text-3xl font-black text-slate-950">
                {contactsCount === null ? "—" : contactsCount.toLocaleString("fr-FR")}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Contacts enregistrés
              </p>
            </article>

            <article className="rounded-2xl border border-[#e8ebf5] bg-white p-5 shadow-sm shadow-slate-100 transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">
                  Campagnes
                </p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eeeeff] text-[#0000ff]">
                  <Send size={20} />
                </span>
              </div>
              <p className="mt-5 text-3xl font-black text-slate-950">—</p>
              <p className="mt-2 text-xs text-slate-400">
                Fonctionnalité à venir
              </p>
            </article>

            <article className="rounded-2xl border border-[#e8ebf5] bg-white p-5 shadow-sm shadow-slate-100 transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">
                  Messages envoyés
                </p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eeeeff] text-[#0000ff]">
                  <MessageCircle size={20} />
                </span>
              </div>
              <p className="mt-5 text-3xl font-black text-slate-950">—</p>
              <p className="mt-2 text-xs text-slate-400">
                Disponible après connexion WhatsApp
              </p>
            </article>

            <article className="rounded-2xl border border-[#e8ebf5] bg-white p-5 shadow-sm shadow-slate-100 transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">
                  Taux de livraison
                </p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eeeeff] text-[#0000ff]">
                  <ChartNoAxesCombined size={20} />
                </span>
              </div>
              <p className="mt-5 text-3xl font-black text-slate-950">—</p>
              <p className="mt-2 text-xs text-slate-400">
                Statistique à venir
              </p>
            </article>
          </div>

          {/* Sections inférieures */}
          <div className="mt-6 grid gap-5 xl:grid-cols-3">
            <article className="rounded-2xl border border-[#e8ebf5] bg-white p-6 shadow-sm shadow-slate-100 xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0000ff]">
                    Configuration
                  </p>
                  <h3 className="mt-2 text-lg font-extrabold text-slate-950">
                    Votre espace est en préparation
                  </h3>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eeeeff] text-[#0000ff]">
                  <ArrowUpRight size={20} />
                </span>
              </div>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Retrouvez ici les principales étapes de mise en place de votre
                plateforme.
              </p>

              <div className="mt-6 space-y-3">
                {[
                  {
                    label: "Authentification et accès utilisateurs",
                    done: true,
                  },
                  {
                    label: "Connexion à la base de données Supabase",
                    done: true,
                  },
                  {
                    label: "Gestion et importation des contacts",
                    done: true,
                  },
                  {
                    label: "Connexion à l’API WhatsApp Business officielle",
                    done: false,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-3 rounded-xl border border-[#edf0f8] bg-[#fafbff] p-3"
                  >
                    {item.done ? (
                      <CheckCircle2
                        size={20}
                        className="shrink-0 text-[#0000ff]"
                      />
                    ) : (
                      <Clock3
                        size={20}
                        className="shrink-0 text-slate-400"
                      />
                    )}
                    <span
                      className={`text-sm font-medium ${
                        item.done ? "text-slate-700" : "text-slate-500"
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="ml-auto text-[10px] font-bold uppercase text-slate-400">
                      {item.done ? "Terminé" : "À faire"}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            <article className="relative overflow-hidden rounded-2xl bg-[#0000ff] p-6 text-white shadow-xl shadow-blue-200">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full border-[25px] border-white/10" />
              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                  <MessageCircle size={24} />
                </div>

                <p className="mt-6 text-xs font-bold uppercase tracking-widest text-blue-200">
                  Prochaine étape
                </p>

                <h3 className="mt-2 text-xl font-black">
                  WhatsApp Business
                </h3>

                <p className="mt-3 text-sm leading-6 text-blue-100">
                  Préparez la connexion de votre compte WhatsApp Business
                  officiel pour gérer vos futures campagnes depuis Woke Connect.
                </p>

                <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white">
                  <Clock3 size={15} />
                  Connexion à venir
                </div>
              </div>
            </article>
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            Woke Connect · Votre plateforme de communication
          </p>
        </div>
      </section>
    </main>
  );
}
