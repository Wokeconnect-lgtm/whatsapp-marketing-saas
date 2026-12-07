
"use client";

import Link from "next/link";
import { useState, type FormEvent, type ChangeEvent } from "react";
import {
  LayoutDashboard,
  Contact,
  Send,
  MessageCircle,
  ChartNoAxesCombined,
  Users,
  Settings,
  LogOut,
  Plus,
  Search,
  Upload,
  Download,
  X,
  Trash2,
} from "lucide-react";

type ContactItem = {
  id: number;
  name: string;
  phone: string;
  email: string;
};

export default function ContactsPage() {
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  function handleAddContact(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const newContact = {
      id: Date.now(),
      name,
      phone,
      email,
    };

    setContacts((previous) => [...previous, newContact]);
    setName("");
    setPhone("");
    setEmail("");
    setShowForm(false);
  }

  function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    file.text().then((content) => {
      const lines = content.split(/\r?\n/).filter((line) => line.trim());
      const imported = lines.slice(1).map((line, index) => {
        const columns = line.split(/[;,]/).map((value) =>
          value.trim().replace(/^"|"$/g, "")
        );

        return {
          id: Date.now() + index,
          name: columns[0] || "",
          phone: columns[1] || "",
          email: columns[2] || "",
        };
      }).filter((contact) => contact.name && contact.phone);

      setContacts((previous) => [...previous, ...imported]);
      e.target.value = "";
      alert(`${imported.length} contact(s) importé(s).`);
    });
  }

  function deleteContact(id: number) {
    setContacts((previous) => previous.filter((contact) => contact.id !== id));
  }

  const filteredContacts = contacts.filter((contact) =>
    `${contact.name} ${contact.phone} ${contact.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-slate-50 md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-5 md:block">
        <Link href="/" className="flex items-center gap-3 px-2 py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 font-black text-white">W</span>
          <span className="font-black">Woke <span className="text-orange-500">Connect</span></span>
        </Link>

        <p className="mb-3 mt-10 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          Espace de travail
        </p>

        <nav className="space-y-1">
          <Link href="/dashboard" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <LayoutDashboard size={18} /> Vue d’ensemble
          </Link>
          <Link href="/contacts" className="flex items-center gap-3 rounded-xl bg-orange-50 px-3 py-3 text-sm font-semibold text-orange-600">
            <Contact size={18} /> Contacts
          </Link>
          {[
            { label: "Campagnes", icon: Send },
            { label: "Conversations", icon: MessageCircle },
            { label: "Statistiques", icon: ChartNoAxesCombined },
            { label: "Équipe", icon: Users },
            { label: "Paramètres", icon: Settings },
          ].map(({ label, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600">
              <Icon size={18} /> {label}
            </div>
          ))}
        </nav>

        <div className="mt-12 px-3 text-xs text-slate-400">
          Woke Connect · Version initiale
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">
          <div>
            <p className="text-sm text-slate-500">Espace de travail</p>
            <h1 className="text-xl font-black text-slate-950">Contacts</h1>
          </div>
          <Link href="/login" className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">
            <LogOut size={16} /> Connexion
          </Link>
        </header>

        <div className="p-6 md:p-9">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black text-slate-950">Gestion des contacts</h2>
              <p className="mt-1 text-sm text-slate-500">
                Organisez et gérez vos contacts WhatsApp.
              </p>
            </div>

            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              <Plus size={18} /> Ajouter un contact
            </button>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-semibold text-slate-500">Total des contacts</p>
              <p className="mt-2 text-3xl font-black text-slate-950">{contacts.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-semibold text-slate-500">Contacts affichés</p>
              <p className="mt-2 text-3xl font-black text-slate-950">{filteredContacts.length}</p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un nom, un numéro ou un e-mail..."
                  className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <Upload size={17} /> Importer un fichier CSV
                <input type="file" accept=".csv,.txt" className="hidden" onChange={handleImport} />
              </label>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-3 py-4 font-semibold">Nom</th>
                    <th className="px-3 py-4 font-semibold">Téléphone</th>
                    <th className="px-3 py-4 font-semibold">E-mail</th>
                    <th className="px-3 py-4 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.map((contact) => (
                    <tr key={contact.id} className="border-b border-slate-100">
                      <td className="px-3 py-4 font-semibold text-slate-800">{contact.name}</td>
                      <td className="px-3 py-4 text-slate-600">{contact.phone}</td>
                      <td className="px-3 py-4 text-slate-600">{contact.email || "—"}</td>
                      <td className="px-3 py-4 text-right">
                        <button onClick={() => deleteContact(contact.id)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" title="Supprimer">
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredContacts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-14 text-center">
                        <Contact className="mx-auto text-slate-300" size={35} />
                        <p className="mt-3 font-semibold text-slate-700">
                          {search ? "Aucun résultat trouvé" : "Aucun contact pour le moment"}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          Ajoutez un contact ou importez votre fichier CSV.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900">Ajouter un contact</h3>
              <button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddContact} className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Nom complet *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Jean Kouassi" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400" />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Numéro WhatsApp *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ex. +225 0700000000" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400" />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Adresse e-mail</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Ex. contact@email.com" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400" />
              </div>
              <button type="submit" className="w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white hover:bg-orange-600">
                Enregistrer le contact
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
