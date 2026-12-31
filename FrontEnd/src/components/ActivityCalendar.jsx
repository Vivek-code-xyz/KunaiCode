import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, BarChart2, Lightbulb, Trophy } from 'lucide-react';
import axiosClient from '../utils/axiosClient';
import { CardBackdrop } from './ui/CardBackdrop';

export default function ActivityCalendar({ solvedProblems = [], allProblems = [] }) {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activityData, setActivityData] = useState({
    streak: 0,
    maxStreak: 0,
    activeDates: [],
    monthlyCounts: {}
  });

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const { data } = await axiosClient.get('/problem/user/activity');
        if (data && typeof data === 'object') {
          setActivityData(data);
        }
      } catch (err) {
        console.log('Activity fetch notice:', err.message);
      }
    };

    fetchActivity();
  }, [solvedProblems.length]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Calendar matrix calculation
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const calendarDays = [];

  // Trailing previous month days
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    calendarDays.push({
      day: daysInPrevMonth - i,
      isCurrentMonth: false,
      dateString: `${year}-${String(month).padStart(2, '0')}-${String(daysInPrevMonth - i).padStart(2, '0')}`
    });
  }

  // Current month days
  const today = new Date();
  const isCurrentYearAndMonth = today.getFullYear() === year && today.getMonth() === month;
  const todayDateNum = today.getDate();

  for (let day = 1; day <= daysInCurrentMonth; day++) {
    const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarDays.push({
      day,
      isCurrentMonth: true,
      isToday: isCurrentYearAndMonth && day === todayDateNum,
      dateString
    });
  }

  // Trailing next month days to complete rows
  const remainingCells = (calendarDays.length % 7 === 0) ? 0 : 7 - (calendarDays.length % 7);
  for (let i = 1; i <= remainingCells; i++) {
    calendarDays.push({
      day: i,
      isCurrentMonth: false,
      dateString: `${year}-${String(month + 2).padStart(2, '0')}-${String(i).padStart(2, '0')}`
    });
  }

  const activeDatesSet = new Set(activityData.activeDates || []);

  // Breakdown statistics for Donut chart
  const easyTotal = allProblems.filter((p) => p.difficulty?.toLowerCase() === 'easy').length || 1;
  const easySolved = solvedProblems.filter((p) => p.difficulty?.toLowerCase() === 'easy').length;

  const medTotal = allProblems.filter((p) => p.difficulty?.toLowerCase() === 'medium').length || 1;
  const medSolved = solvedProblems.filter((p) => p.difficulty?.toLowerCase() === 'medium').length;

  const hardTotal = allProblems.filter((p) => p.difficulty?.toLowerCase() === 'hard').length || 1;
  const hardSolved = solvedProblems.filter((p) => p.difficulty?.toLowerCase() === 'hard').length;

  const totalProblems = allProblems.length || 42;
  const totalSolved = solvedProblems.length;
  const percentComplete = Math.min(100, Math.round((totalSolved / totalProblems) * 100));

  // Donut chart calculations
  const radius = 38;
  const circumference = 2 * Math.PI * radius; // ~238.76

  const easyShare = easySolved / totalProblems;
  const medShare = medSolved / totalProblems;
  const hardShare = hardSolved / totalProblems;

  const easyStroke = easyShare * circumference;
  const medStroke = medShare * circumference;
  const hardStroke = hardShare * circumference;

  const easyOffset = 0;
  const medOffset = -easyStroke;
  const hardOffset = -(easyStroke + medStroke);

  // Next Milestone Target
  let nextMilestone = 10;
  if (totalSolved >= 10 && totalSolved < 30) nextMilestone = 30;
  else if (totalSolved >= 30 && totalSolved < 50) nextMilestone = 50;
  else if (totalSolved >= 50 && totalSolved < 100) nextMilestone = 100;
  else if (totalSolved >= 100) nextMilestone = Math.ceil((totalSolved + 1) / 50) * 50;

  const milestoneProgress = Math.min(100, Math.round((totalSolved / nextMilestone) * 100));

  return (
    <aside className="w-full space-y-4">
      {/* 1. Calendar Card */}
      <div className="relative overflow-hidden bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-2xl p-4 transition-colors">
        <CardBackdrop variant={0} />
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2e2e2e]">
          <div className="flex items-center gap-2">
            <CalendarIcon size={18} className="text-slate-700 dark:text-zinc-300" />
            <h3 className="font-bold text-sm text-slate-800 dark:text-zinc-100">Calendar</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-[#2e2e2e] transition-colors cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200 min-w-28 text-center">
              {monthNames[month]} {year}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-[#2e2e2e] transition-colors cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Days of Week */}
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 dark:text-zinc-500 pt-3 pb-1">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {calendarDays.map((item, idx) => {
            const isActive = activeDatesSet.has(item.dateString);
            const isToday = item.isToday;

            return (
              <div
                key={idx}
                className="h-7 w-7 mx-auto flex items-center justify-center text-xs font-medium rounded-full transition-colors"
              >
                {isActive ? (
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center">
                    {item.day}
                  </span>
                ) : isToday ? (
                  <span className="w-6 h-6 rounded-full border-2 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center">
                    {item.day}
                  </span>
                ) : (
                  <span
                    className={
                      item.isCurrentMonth
                        ? "text-slate-700 dark:text-zinc-300"
                        : "text-slate-300 dark:text-zinc-600"
                    }
                  >
                    {item.day}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-[11px] font-medium text-slate-500 dark:text-zinc-400 pt-3 mt-2 border-t border-slate-100 dark:border-[#2e2e2e]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
            <span>Solved</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span>Attempted</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-500"></span>
            <span>Today</span>
          </div>
        </div>
      </div>

      {/* 2. Progress Summary Card */}
      <div className="relative overflow-hidden bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-2xl p-4 transition-colors">
        <CardBackdrop variant={1} />
        <div className="relative z-10 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-[#2e2e2e]">
          <BarChart2 size={18} className="text-slate-700 dark:text-zinc-300" />
          <h3 className="font-bold text-sm text-slate-800 dark:text-zinc-100">Progress Summary</h3>
        </div>

        {/* Donut Chart */}
        <div className="flex flex-col items-center justify-center my-4">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              {/* Background Ring */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="stroke-slate-100 dark:stroke-[#2e2e2e] fill-none"
                strokeWidth="10"
              />
              {/* Easy Segment (Green) */}
              {easyStroke > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#10b981"
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray={`${easyStroke} ${circumference}`}
                  strokeDashoffset={easyOffset}
                  strokeLinecap="round"
                />
              )}
              {/* Medium Segment (Amber) */}
              {medStroke > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#f59e0b"
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray={`${medStroke} ${circumference}`}
                  strokeDashoffset={medOffset}
                  strokeLinecap="round"
                />
              )}
              {/* Hard Segment (Rose) */}
              {hardStroke > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#ef4444"
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray={`${hardStroke} ${circumference}`}
                  strokeDashoffset={hardOffset}
                  strokeLinecap="round"
                />
              )}
            </svg>

            {/* Inner Center Text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-base font-extrabold text-slate-900 dark:text-zinc-100 tracking-tight">
                {totalSolved} / {totalProblems}
              </span>
              <span className="text-[10px] font-medium text-slate-400 dark:text-zinc-500">
                Problems Done
              </span>
            </div>
          </div>

          {/* Breakdown Stats */}
          <div className="w-full grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-[#2e2e2e] text-center">
            <div>
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Easy</span>
              </div>
              <p className="text-xs font-bold text-slate-800 dark:text-zinc-200 mt-1">
                {easySolved} <span className="text-slate-400 font-normal">/ {easyTotal}</span>
              </p>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>Medium</span>
              </div>
              <p className="text-xs font-bold text-slate-800 dark:text-zinc-200 mt-1">
                {medSolved} <span className="text-slate-400 font-normal">/ {medTotal}</span>
              </p>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span>Hard</span>
              </div>
              <p className="text-xs font-bold text-slate-800 dark:text-zinc-200 mt-1">
                {hardSolved} <span className="text-slate-400 font-normal">/ {hardTotal}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Keep Solving Card - Re-designed to match mockup */}
      <div className="relative overflow-hidden bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-xs transition-colors">
        <CardBackdrop variant={2} />
        <div className="relative z-10 w-12 h-12 rounded-2xl bg-[#eafaf1] dark:bg-[#193325] text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <Lightbulb size={24} />
        </div>
        <div className="relative z-10 space-y-0.5 min-w-0">
          <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-tight">
            Keep solving!
          </h4>
          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-snug">
            You're {percentComplete}% complete. Focus on hard problems to level up faster!
          </p>
        </div>
      </div>

      {/* 4. Next Milestone Card - Re-designed to match mockup */}
      <div
        onClick={() => navigate('/profile')}
        className="relative overflow-hidden bg-[#f8fdfa] dark:bg-[#1f1f23] border border-[#c6efd9] dark:border-[#2a3f33] rounded-2xl p-4 sm:p-5 space-y-3 cursor-pointer hover:border-emerald-400 dark:hover:border-emerald-500 shadow-xs transition-all group"
      >
        <CardBackdrop variant={0} />
        <div className="relative z-10 flex items-center justify-between gap-3">
          {/* Left: Icon & Text */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#eafaf1] dark:bg-[#193325] text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Trophy size={22} />
            </div>
            <div className="space-y-0.5 truncate">
              <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-tight">
                Next Milestone
              </h4>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Complete {nextMilestone} problems
              </p>
            </div>
          </div>

          {/* Right: Progress ratio & Navigation Chevron */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {totalSolved} / {nextMilestone}
            </span>
            <ChevronRight
              size={18}
              className="text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform"
            />
          </div>
        </div>

        {/* Slim Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-[#d7f5e5] dark:bg-[#183626] overflow-hidden">
          <div
            className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${milestoneProgress}%` }}
          />
        </div>
      </div>
    </aside>
  );
}
