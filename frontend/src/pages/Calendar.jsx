import { useState, useEffect } from 'react';
import { holidayAPI, leaveAPI } from '../services/api';

const Calendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [holidays, setHolidays] = useState([]);
  const [myLeaves, setMyLeaves] = useState([]);

  useEffect(() => {
    fetchData();
  }, [currentDate]);

  const fetchData = async () => {
    try {
      const [holidayRes, leaveRes] = await Promise.all([
        holidayAPI.getAll({ year: currentDate.getFullYear() }),
        leaveAPI.getMyLeaves({ status: 'approved' })
      ]);
      setHolidays(holidayRes.data.data);
      setMyLeaves(leaveRes.data.data);
    } catch (error) {
      console.error('Calendar fetch error:', error);
    }
  };

  const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();

  const isHoliday = (day) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return holidays.find(h => h.date.split('T')[0] === dateStr);
  };

  const isOnLeave = (day) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return myLeaves.find(l => dateStr >= l.start_date.split('T')[0] && dateStr <= l.end_date.split('T')[0]);
  };

  const isToday = (day) => {
    const today = new Date();
    return day === today.getDate() && currentDate.getMonth() === today.getMonth() && currentDate.getFullYear() === today.getFullYear();
  };

  const isWeekend = (day) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return date.getDay() === 0 || date.getDay() === 6;
  };

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Company Calendar</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View holidays, leaves, and team availability</p>
      </div>

      <div className="card">
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={prevMonth} className="btn-secondary p-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </h2>
          <button onClick={nextMonth} className="btn-secondary p-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs font-medium text-gray-500 dark:text-gray-400 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {emptyDays.map(i => <div key={`empty-${i}`} className="h-12 sm:h-16"></div>)}
          {days.map(day => {
            const holiday = isHoliday(day);
            const leave = isOnLeave(day);
            const today = isToday(day);
            const weekend = isWeekend(day);

            return (
              <div
                key={day}
                className={`h-12 sm:h-16 rounded-lg flex flex-col items-center justify-center relative text-sm transition-colors ${
                  today ? 'bg-primary-600 text-white font-bold ring-2 ring-primary-300' :
                  holiday ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                  leave ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                  weekend ? 'bg-gray-100 dark:bg-gray-700/50 text-gray-400' :
                  'text-gray-900 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30'
                }`}
                title={holiday?.name || leave?.reason || ''}
              >
                <span>{day}</span>
                {holiday && <span className="text-[8px] sm:text-[10px] mt-0.5 truncate max-w-full px-1">{holiday.name}</span>}
                {leave && !holiday && <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-0.5"></span>}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex flex-wrap gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-primary-600 rounded"></div>
            <span className="text-xs text-gray-600 dark:text-gray-400">Today</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-100 border border-red-300 rounded"></div>
            <span className="text-xs text-gray-600 dark:text-gray-400">Holiday</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-100 border border-blue-300 rounded"></div>
            <span className="text-xs text-gray-600 dark:text-gray-400">On Leave</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-100 border border-gray-300 rounded"></div>
            <span className="text-xs text-gray-600 dark:text-gray-400">Weekend</span>
          </div>
        </div>
      </div>

      {/* Upcoming Events */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Upcoming Holidays</h3>
          <div className="space-y-2">
            {holidays.filter(h => new Date(h.date) >= new Date()).slice(0, 5).map(h => (
              <div key={h.id} className="flex items-center justify-between text-sm">
                <span className="text-gray-700 dark:text-gray-300">{h.name}</span>
                <span className="text-gray-500 text-xs">{new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </div>
            ))}
            {holidays.filter(h => new Date(h.date) >= new Date()).length === 0 && (
              <p className="text-gray-500 text-sm">No upcoming holidays</p>
            )}
          </div>
        </div>
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">My Approved Leaves</h3>
          <div className="space-y-2">
            {myLeaves.filter(l => new Date(l.end_date) >= new Date()).slice(0, 5).map(l => (
              <div key={l.id} className="flex items-center justify-between text-sm">
                <span className="text-gray-700 dark:text-gray-300">{l.leave_code} - {l.total_days} day(s)</span>
                <span className="text-gray-500 text-xs">{new Date(l.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </div>
            ))}
            {myLeaves.filter(l => new Date(l.end_date) >= new Date()).length === 0 && (
              <p className="text-gray-500 text-sm">No upcoming leaves</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calendar;
