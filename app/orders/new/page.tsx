'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Navbar } from '@/components/Navbar';
import { servicesService } from '@/services/services.service';
import { useAuthStore } from '@/store/useAuthStore';
import {
  ShieldCheck,
  Clock,
  MapPin,
  Calendar,
  Headphones,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/Skeleton';

function NewOrderContent() {
  const searchParams = useSearchParams();
  const serviceId = searchParams.get('serviceId') || '';
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  // The client's own saved address, or empty: never an invented one (owner's rule: no demo data).
  const [address, setAddress] = useState(user?.addresses?.[0]?.addressText || '');
  const [preferredTime, setPreferredTime] = useState('');
  const [notes, setNotes] = useState('');

  // Fetch Service Details
  const { data: service, isLoading } = useQuery({
    queryKey: ['service-detail', serviceId],
    queryFn: () => servicesService.getServiceById(serviceId),
    enabled: !!serviceId,
  });

  const handleBooking = () => {
    if (!isAuthenticated) {
      toast.info('Please log in first to confirm your booking.');
      // Come back to this booking form once the visitor has signed in.
      router.push(`/?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    // Direct Flow A Counselor consultation for order dispatch
    toast.success('Consultation session initialized for this service!');
    router.push(`/chat?serviceId=${encodeURIComponent(serviceId)}`);
  };

  return (
    <div className="min-h-screen bg-surface dark:bg-black text-ink dark:text-zinc-50">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <Link
            href="/"
            className="text-xs font-semibold text-primary hover:text-primary dark:text-emerald-400 mb-2 inline-block"
          >
            ← Back to Services
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink dark:text-white">
            Confirm Service Booking
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Review service specifications and connect with counselor for fast specialist assignment
          </p>
        </div>

        {isLoading ? (
          <div className="h-64 bg-white dark:bg-zinc-900 border border-line dark:border-zinc-800 rounded-3xl animate-pulse" />
        ) : (
          <div className="space-y-6">
            {/* Service Summary Card */}
            <div className="bg-white dark:bg-zinc-900 border border-line dark:border-zinc-800 rounded-3xl p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-secondary text-primary dark:bg-emerald-950/60 dark:text-emerald-300">
                    Verified Service
                  </span>
                  {/* Everything below comes from the server: a skeleton in its place until it does. */}
                  {service?.name ? (
                    <h2 className="text-xl font-bold text-ink dark:text-white mt-2">{service.name}</h2>
                  ) : (
                    <Skeleton className="mt-2 h-[28px] w-[220px] rounded-[6px]" />
                  )}
                  {service?.description ? (
                    <p className="text-xs text-muted mt-1 leading-relaxed">{service.description}</p>
                  ) : (
                    <Skeleton className="mt-2 h-[16px] w-[280px] rounded-[4px]" />
                  )}
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-muted block">Base Price</span>
                  {service?.basePrice != null ? (
                    <span className="text-2xl font-black text-primary dark:text-emerald-400">৳ {Number(service.basePrice).toFixed(0)}</span>
                  ) : (
                    <Skeleton className="ml-auto mt-[4px] h-[28px] w-[90px] rounded-[6px]" />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-line dark:border-zinc-800 text-xs">
                <div className="flex items-center gap-2 text-muted dark:text-zinc-400">
                  <Clock className="w-4 h-4 text-primary" />
                  {service?.durationMin != null ? <span>Est. {service.durationMin} mins</span> : <Skeleton className="h-[14px] w-[80px] rounded-[4px]" />}
                </div>
                <div className="flex items-center gap-2 text-muted dark:text-zinc-400">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <span>7-Day Warranty</span>
                </div>
                <div className="flex items-center gap-2 text-muted dark:text-zinc-400 col-span-2 sm:col-span-1">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Verified Experts</span>
                </div>
              </div>
            </div>

            {/* Booking Details Form */}
            <div className="bg-white dark:bg-zinc-900 border border-line dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-ink dark:text-white">
                Service Location & Scheduling
              </h3>

              <div>
                <label className="block text-xs font-semibold text-ink dark:text-zinc-300 mb-1.5">
                  Service Address
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter full address..."
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-surface dark:bg-zinc-950 border border-line dark:border-zinc-800 rounded-xl focus:outline-none focus:border-primary text-ink dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink dark:text-zinc-300 mb-1.5">
                  Preferred Arrival Time
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    placeholder="e.g. Tomorrow 10:00 AM"
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-surface dark:bg-zinc-950 border border-line dark:border-zinc-800 rounded-xl focus:outline-none focus:border-primary text-ink dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink dark:text-zinc-300 mb-1.5">
                  Problem Description / Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Describe your issue or any specific requirements..."
                  className="w-full p-3 text-xs bg-surface dark:bg-zinc-950 border border-line dark:border-zinc-800 rounded-xl focus:outline-none focus:border-primary text-ink dark:text-white resize-none"
                />
              </div>
            </div>

            {/* Confirm & Connect Button */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleBooking}
                className="w-full sm:flex-1 py-3.5 bg-primary hover:bg-primary text-white text-xs sm:text-sm font-bold rounded-2xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                <span>Confirm & Connect With Counselor</span>
              </button>

              <Link
                href="/"
                className="w-full sm:w-auto px-6 py-3.5 text-center bg-surface hover:bg-surface dark:bg-zinc-800 dark:hover:bg-zinc-700 text-ink dark:text-zinc-200 text-xs sm:text-sm font-semibold rounded-2xl transition-all"
              >
                Cancel
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function NewOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface dark:bg-black text-muted text-sm">
          Loading Booking Details...
        </div>
      }
    >
      <NewOrderContent />
    </Suspense>
  );
}
