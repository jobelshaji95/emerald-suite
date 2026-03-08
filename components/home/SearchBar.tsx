"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { CalendarDays, Users, Search } from "lucide-react";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { GuestSelector } from "@/components/ui/GuestSelector";

export function SearchBar() {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [guests, setGuests] = useState(1);
  const [calOpen, setCalOpen] = useState(false);
  const [guestOpen, setGuestOpen] = useState(false);
  const calRef = useRef<HTMLDivElement>(null);
  const guestRef = useRef<HTMLDivElement>(null);

  // Close popovers on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (calRef.current && !calRef.current.contains(e.target as Node)) {
        setCalOpen(false);
      }
      if (guestRef.current && !guestRef.current.contains(e.target as Node)) {
        setGuestOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleDateChange(ci: Date, co: Date) {
    setCheckIn(ci);
    setCheckOut(co);
    setCalOpen(false);
  }

  function handleSearch() {
    const params = new URLSearchParams();
    if (checkIn) params.set("checkIn", format(checkIn, "yyyy-MM-dd"));
    if (checkOut) params.set("checkOut", format(checkOut, "yyyy-MM-dd"));
    params.set("guests", String(guests));
    router.push(`/properties?${params.toString()}`);
  }

  const datesLabel =
    checkIn && checkOut
      ? `${format(checkIn, "d MMM")} — ${format(checkOut, "d MMM")}`
      : "Select dates";

  return (
    <div className="w-full max-w-3xl mx-auto backdrop-blur-xl bg-white/[0.06] border border-white/10 rounded-[2px] flex flex-col md:flex-row items-stretch md:items-center overflow-visible">
      {/* Dates */}
      <div ref={calRef} className="relative flex-1 border-b md:border-b-0 md:border-r border-white/10">
        <button
          onClick={() => { setCalOpen((o) => !o); setGuestOpen(false); }}
          className="w-full flex items-center gap-3 px-5 py-4 text-left group hover:bg-white/5 transition-colors"
        >
          <CalendarDays className="w-4 h-4 text-emerald-light shrink-0" />
          <div>
            <p className="font-sans text-[9px] uppercase tracking-[0.2em] text-off-white/40 mb-0.5">
              Dates
            </p>
            <p
              className={`font-sans text-sm ${checkIn ? "text-off-white" : "text-off-white/40"}`}
            >
              {datesLabel}
            </p>
          </div>
        </button>

        {calOpen && (
          <div className="absolute bottom-full left-0 mb-2 z-50">
            <DateRangePicker onChange={handleDateChange} />
          </div>
        )}
      </div>

      {/* Guests */}
      <div ref={guestRef} className="relative border-b md:border-b-0 md:border-r border-white/10">
        <button
          onClick={() => { setGuestOpen((o) => !o); setCalOpen(false); }}
          className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-white/5 transition-colors"
        >
          <Users className="w-4 h-4 text-emerald-light shrink-0" />
          <div>
            <p className="font-sans text-[9px] uppercase tracking-[0.2em] text-off-white/40 mb-0.5">
              Guests
            </p>
            <p className="font-sans text-sm text-off-white">
              {guests} {guests === 1 ? "guest" : "guests"}
            </p>
          </div>
        </button>

        {guestOpen && (
          <div className="absolute bottom-full left-0 mb-2 z-50 bg-[#111111] border border-white/[0.08] rounded-[2px] p-4">
            <p className="font-sans text-[9px] uppercase tracking-[0.2em] text-off-white/40 mb-3">
              Number of guests
            </p>
            <GuestSelector value={guests} onChange={setGuests} max={6} />
          </div>
        )}
      </div>

      {/* Search */}
      <button
        onClick={handleSearch}
        className="flex items-center justify-center gap-2 px-7 py-4 bg-emerald text-near-black font-sans text-sm font-medium hover:bg-emerald-light transition-colors"
      >
        <Search className="w-4 h-4" />
        <span>Search</span>
      </button>
    </div>
  );
}
