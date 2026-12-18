import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../api/adminApi';
import { EVENT_CATEGORIES } from '../utils/constants';
import { AdminNav } from '../components/layout/AdminNav';
import { Button } from '../components/common/Button';

export function AdminCreateEvent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    title: '',
    artist: '',
    category: 'electronic',
    venue: '',
    city: '',
    date: '2027-06-15T19:30',
    posterUrl: '',
    description: '',
    vipPrice: 12000,
    premiumPrice: 7000,
    goldPrice: 4000,
    generalPrice: 2000,
    featured: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.artist.trim() || !form.venue.trim() || !form.city.trim()) {
      setErrorMsg('Title, artist, venue, and city are required.');
      return;
    }
    if (form.description.trim() && form.description.trim().length < 5) {
      setErrorMsg('Description must be at least 5 characters.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const sections = [
        { id: 'VIP', name: 'VIP Floor Pit', price: Number(form.vipPrice), rows: 10, seatsPerRow: 40, tierOrder: 1 },
        { id: 'Premium', name: 'Premium Lower Bowl', price: Number(form.premiumPrice), rows: 20, seatsPerRow: 60, tierOrder: 2 },
        { id: 'Gold', name: 'Gold Mid Tier', price: Number(form.goldPrice), rows: 25, seatsPerRow: 80, tierOrder: 3 },
        { id: 'General', name: 'General Grandstand', price: Number(form.generalPrice), rows: 30, seatsPerRow: 100, tierOrder: 4 },
      ];

      const res = await adminApi.createEvent({
        title: form.title.trim(),
        artist: form.artist.trim(),
        category: form.category,
        venue: form.venue.trim(),
        city: form.city.trim(),
        date: new Date(form.date).toISOString(),
        posterUrl: form.posterUrl.trim() || undefined,
        description: form.description.trim() || 'Live stadium concert experience.',
        featured: form.featured,
        sections,
      });

      const createdId = res.event?.id;
      if (createdId) {
        await adminApi.generateSeats(createdId, { sections });
      }

      await queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Concert event created and seats generated!');
      navigate('/admin/events');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not create event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20">
      <AdminNav />

      <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/80 p-6 sm:p-8">
          <div className="flex items-center gap-3 pb-5 border-b border-zinc-100 dark:border-white/8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-white">
                Create Concert Event
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Creates the concert and initializes VIP, Premium, Gold, and General arena sections.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Concert Title *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={handleChange('title')}
                  placeholder="Eclipse Arena Tour 2027"
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Headliner Artist *
                </label>
                <input
                  type="text"
                  value={form.artist}
                  onChange={handleChange('artist')}
                  placeholder="Aether & The Echoes"
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Venue *
                </label>
                <input
                  type="text"
                  value={form.venue}
                  onChange={handleChange('venue')}
                  placeholder="DY Patil Stadium"
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={handleChange('city')}
                  placeholder="Mumbai"
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={handleChange('category')}
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm focus:border-rose-500 focus:outline-none"
                >
                  {EVENT_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Event Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={form.date}
                  onChange={handleChange('date')}
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Poster Image URL (optional)
                </label>
                <input
                  type="url"
                  value={form.posterUrl}
                  onChange={handleChange('posterUrl')}
                  placeholder="https://images.unsplash.com/..."
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={handleChange('description')}
                placeholder="Describe the tour production, sound system, and stage layout..."
                className="w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 p-3 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 pt-2 border-t border-zinc-100 dark:border-white/8">
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">VIP Price</label>
                <input
                  type="number"
                  min="100"
                  value={form.vipPrice}
                  onChange={handleChange('vipPrice')}
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">Premium Price</label>
                <input
                  type="number"
                  min="100"
                  value={form.premiumPrice}
                  onChange={handleChange('premiumPrice')}
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">Gold Price</label>
                <input
                  type="number"
                  min="100"
                  value={form.goldPrice}
                  onChange={handleChange('goldPrice')}
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">General Price</label>
                <input
                  type="number"
                  min="100"
                  value={form.generalPrice}
                  onChange={handleChange('generalPrice')}
                  className="h-10 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950 px-3 font-mono text-sm"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={handleChange('featured')}
                className="h-4 w-4 rounded accent-rose-600"
              />
              Feature this concert on the landing page
            </label>

            <div className="pt-2 flex justify-end gap-3">
              <Button variant="outline" onClick={() => navigate('/admin/events')}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                Publish Event &amp; Generate 6,600 Seats
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
