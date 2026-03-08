"use client";

import { useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameDay,
  isWithinInterval,
  isBefore,
  isAfter,
  addMonths,
  subMonths,
  format,
  isSameMonth,
  isToday,
  startOfDay,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  onChange: (checkIn: Date, checkOut: Date) => void;
  disabledDates?: Date[];
  className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function DateRangePicker({
  onChange,
  disabledDates = [],
  className,
}: DateRangePickerProps) {
  const today = startOfDay(new Date());
  const [viewMonth, setViewMonth] = useState(startOfMonth(today));
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [hovered, setHovered] = useState<Date | null>(null);

  const secondMonth = addMonths(viewMonth, 1);

  function isDisabled(day: Date) {
    if (isBefore(day, today)) return true;
    return disabledDates.some((d) => isSameDay(d, day));
  }

  function handleDayClick(day: Date) {
    if (isDisabled(day)) return;

    if (!checkIn || (checkIn && checkOut)) {
      // Start fresh selection
      setCheckIn(day);
      setCheckOut(null);
      setHovered(null);
    } else {
      // Second click — set checkOut (must be after checkIn)
      if (isBefore(day, checkIn)) {
        setCheckIn(day);
        setCheckOut(null);
      } else if (isSameDay(day, checkIn)) {
        return;
      } else {
        setCheckOut(day);
        onChange(checkIn, day);
      }
    }
  }

  function getDayState(day: Date) {
    const rangeEnd = checkOut ?? (checkIn && hovered ? hovered : null);
    const isStart = checkIn ? isSameDay(day, checkIn) : false;
    const isEnd = checkOut ? isSameDay(day, checkOut) : false;
    const inRange =
      checkIn && rangeEnd && isAfter(rangeEnd, checkIn)
        ? isWithinInterval(day, { start: checkIn, end: rangeEnd }) &&
          !isStart &&
          !isEnd
        : false;

    return { isStart, isEnd, inRange };
  }

  return (
    <div
      className={cn(
        "bg-[#111111] border border-white/[0.08] rounded-[2px] p-4 select-none",
        className
      )}
    >
      {/* Navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setViewMonth((m) => subMonths(m, 1))}
          className="p-1.5 text-off-white/40 hover:text-off-white transition-colors rounded-[2px] hover:bg-white/5"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-8 text-sm font-sans text-off-white/60 tracking-wide">
          <span>{format(viewMonth, "MMMM yyyy")}</span>
          <span className="hidden md:block">
            {format(secondMonth, "MMMM yyyy")}
          </span>
        </div>
        <button
          onClick={() => setViewMonth((m) => addMonths(m, 1))}
          className="p-1.5 text-off-white/40 hover:text-off-white transition-colors rounded-[2px] hover:bg-white/5"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Month grids */}
      <div className="flex gap-8">
        <MonthGrid
          month={viewMonth}
          checkIn={checkIn}
          checkOut={checkOut}
          hovered={hovered}
          today={today}
          onDayClick={handleDayClick}
          onDayHover={setHovered}
          isDisabled={isDisabled}
          getDayState={getDayState}
        />
        <div className="hidden md:block">
          <MonthGrid
            month={secondMonth}
            checkIn={checkIn}
            checkOut={checkOut}
            hovered={hovered}
            today={today}
            onDayClick={handleDayClick}
            onDayHover={setHovered}
            isDisabled={isDisabled}
            getDayState={getDayState}
          />
        </div>
      </div>

      {/* Selection summary */}
      {(checkIn || checkOut) && (
        <div className="mt-4 pt-4 border-t border-white/[0.06] flex gap-6 text-xs font-sans">
          <div>
            <span className="text-off-white/40 uppercase tracking-widest">
              Check-in
            </span>
            <p className="text-off-white mt-0.5">
              {checkIn ? format(checkIn, "dd MMM yyyy") : "—"}
            </p>
          </div>
          <div>
            <span className="text-off-white/40 uppercase tracking-widest">
              Check-out
            </span>
            <p className="text-off-white mt-0.5">
              {checkOut ? format(checkOut, "dd MMM yyyy") : "—"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

interface MonthGridProps {
  month: Date;
  checkIn: Date | null;
  checkOut: Date | null;
  hovered: Date | null;
  today: Date;
  onDayClick: (day: Date) => void;
  onDayHover: (day: Date | null) => void;
  isDisabled: (day: Date) => boolean;
  getDayState: (day: Date) => { isStart: boolean; isEnd: boolean; inRange: boolean };
}

function MonthGrid({
  month,
  onDayClick,
  onDayHover,
  isDisabled,
  getDayState,
  today,
}: MonthGridProps) {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const calStart = startOfWeek(monthStart);
  const calEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  return (
    <div className="w-[224px]">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="h-8 flex items-center justify-center text-[10px] font-sans text-off-white/25 uppercase tracking-wide"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Days */}
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const outside = !isSameMonth(day, month);
          const disabled = isDisabled(day);
          const { isStart, isEnd, inRange } = getDayState(day);
          const todayDay = isSameDay(day, today);

          return (
            <button
              key={day.toISOString()}
              onClick={() => onDayClick(day)}
              onMouseEnter={() => !disabled && onDayHover(day)}
              onMouseLeave={() => onDayHover(null)}
              disabled={disabled}
              className={cn(
                "h-8 w-8 mx-auto flex items-center justify-center",
                "text-xs font-sans rounded-[2px] transition-colors duration-100",
                outside && "opacity-0 pointer-events-none",
                disabled && !outside && "text-off-white/20 cursor-not-allowed line-through",
                !disabled && !isStart && !isEnd && !inRange && "text-off-white/70 hover:bg-white/5",
                inRange && !disabled && "bg-emerald/15 text-off-white rounded-none",
                (isStart || isEnd) && "bg-emerald text-near-black font-medium",
                todayDay && !isStart && !isEnd && "underline decoration-gold/60"
              )}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export { DateRangePicker };
