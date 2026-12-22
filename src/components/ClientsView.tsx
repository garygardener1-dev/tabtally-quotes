import { useMemo, useState } from 'react';
import {
  Edit3,
  FilePlus2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Client, Invoice, Quote } from '../types';
import { generateId } from '../utils/calculations';
import { SampleBadge } from './StatusBadge';

interface ClientsViewProps {
  clients: Client[];
  quotes: Quote[];
  invoices: Invoice[];
  onSaveClient: (client: Client) => void;
  onDeleteClient: (clientId: string) => void;
  onStartQuoteForClient: (client: Client) => void;
}

export function ClientsView({
  clients,
  quotes,
  invoices,
  onSaveClient,
  onDeleteClient,
  onStartQuoteForClient,
}: ClientsViewProps) {
  const [search, setSearch] = useState('');
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const openAddForm = () => {
    setEditingClient(null);
    setName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setShowForm(true);
  };

  const openEditForm = (client: Client) => {
    setEditingClient(client);
    setName(client.name);
    setEmail(client.email);
    setPhone(client.phone);
    setAddress(client.address);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const now = new Date().toISOString();
    onSaveClient({
      id: editingClient?.id || generateId('client'),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      createdAt: editingClient?.createdAt || now,
      updatedAt: now,
      isSample: false,
    });
    setShowForm(false);
    setEditingClient(null);
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.email.toLowerCase().includes(term) ||
        c.phone.toLowerCase().includes(term) ||
        c.address.toLowerCase().includes(term)
    );
  }, [clients, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Clients
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Reusable directory of client &amp; customer accounts — auto-saved from quotes &amp; estimates
          </p>
        </div>

        <button
          type="button"
          id="add-client-btn"
          onClick={openAddForm}
          className="btn-primary px-5 py-3 text-sm sm:text-base"
        >
          <Plus className="h-5 w-5" />
          Add Client
        </button>
      </div>

      {/* Add / Edit Client Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card-surface p-5 sm:p-6 space-y-4 border-blue-200">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editingClient ? 'Edit Client' : 'New Client'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dir-client-name" className="label-text">
                Client Name *
              </label>
              <input
                id="dir-client-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name or business name"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="dir-client-phone" className="label-text">
                Phone
              </label>
              <input
                id="dir-client-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 123-4567"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="dir-client-email" className="label-text">
                Email
              </label>
              <input
                id="dir-client-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="dir-client-address" className="label-text">
                Service Address
              </label>
              <input
                id="dir-client-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address, unit, city"
                className="input-field"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" id="save-client-btn" className="btn-primary px-6">
              {editingClient ? 'Save Changes' : 'Save Client'}
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search clients by name, phone, or address..."
          className="input-field pl-10"
        />
      </div>

      {/* Clients Grid */}
      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Users className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-slate-900">No clients found</p>
          <p className="text-sm text-slate-500">
            Add clients here or create a quote and they will be saved automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((client) => {
            const clientQuoteCount = quotes.filter(
              (q) =>
                q.clientId === client.id ||
                q.clientName.toLowerCase() === client.name.toLowerCase()
            ).length;
            const clientInvoiceCount = invoices.filter(
              (i) =>
                i.clientId === client.id ||
                i.clientName.toLowerCase() === client.name.toLowerCase()
            ).length;

            return (
              <div
                key={client.id}
                className="card-surface p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">
                        {client.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-slate-900">
                            {client.name}
                          </h2>
                          {client.isSample && <SampleBadge />}
                        </div>
                        <p className="text-xs text-slate-500">
                          {clientQuoteCount} quote{clientQuoteCount === 1 ? '' : 's'} &bull;{' '}
                          {clientInvoiceCount} invoice
                          {clientInvoiceCount === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(client)}
                        aria-label={`Edit ${client.name}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteClient(client.id)}
                        aria-label={`Delete ${client.name}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1 text-xs text-slate-600">
                    {client.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{client.phone}</span>
                      </p>
                    )}
                    {client.email && (
                      <p className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{client.email}</span>
                      </p>
                    )}
                    {client.address && (
                      <p className="flex items-start gap-2">
                        <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                        <span>{client.address}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onStartQuoteForClient(client)}
                    className="w-full btn-secondary py-2 text-xs text-blue-800 border-blue-200 bg-blue-50/50 hover:bg-blue-100/70"
                  >
                    <FilePlus2 className="h-4 w-4 text-blue-600" />
                    New Quote for {client.name.split(' ')[0]}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
