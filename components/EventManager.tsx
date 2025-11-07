'use client';

import { useState, useEffect } from 'react';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'GMT' },
  { value: 'Europe/Paris', label: 'Central European Time (CET)' },
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST)' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)' },
  { value: 'Asia/Shanghai', label: 'China Standard Time (CST)' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET)' },
  { value: 'UTC', label: 'UTC' }
];

interface EventManagerProps {
  profiles: any[];
  events: any[];
  selectedProfile: any;
  onProfileChange: (profileId: string) => void;
  onEventCreated: () => void;
  onProfileCreated: () => void;
}

export default function EventManager({ 
  profiles, 
  events, 
  selectedProfile, 
  onProfileChange, 
  onEventCreated,
  onProfileCreated 
}: EventManagerProps) {
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([]);
  const [eventTimezone, setEventTimezone] = useState('America/New_York');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('09:00');
  const [viewTimezone, setViewTimezone] = useState('America/New_York');
  const [loading, setLoading] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showAddProfileForm, setShowAddProfileForm] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileTimezone, setNewProfileTimezone] = useState('UTC');
  const [searchTerm, setSearchTerm] = useState('');
  const [showProfileSelector, setShowProfileSelector] = useState(false);
  
  const [showEditModal, setShowEditModal] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [editProfiles, setEditProfiles] = useState<string[]>([]);
  const [editTimezone, setEditTimezone] = useState('America/New_York');
  const [editStartDate, setEditStartDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('09:00');
  const [editEndDate, setEditEndDate] = useState('');
  const [editEndTime, setEditEndTime] = useState('09:00');
 
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      const isProfileDropdown = target.closest('[data-dropdown="profile"]');
      const isProfileSelector = target.closest('[data-dropdown="selector"]');
      
      if (!isProfileDropdown) {
        setShowProfileDropdown(false);
        setShowAddProfileForm(false);
      }
      
      if (!isProfileSelector) {
        setShowProfileSelector(false);
      }
    };

    if (showProfileDropdown || showProfileSelector) {
      setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 0);
      
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showProfileDropdown, showProfileSelector]);

  const handleProfileSelect = (profileId: string) => {
    setSelectedProfiles(prev => 
      prev.includes(profileId) 
        ? prev.filter(id => id !== profileId)
        : [...prev, profileId]
    );
  };

  const handleEditProfileSelect = (profileId: string) => {
    setEditProfiles(prev => 
      prev.includes(profileId) 
        ? prev.filter(id => id !== profileId)
        : [...prev, profileId]
    );
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!newProfileName.trim()) return;

    try {
      const res = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProfileName.trim(), timezone: newProfileTimezone })
      });

      if (res.ok) {
        setNewProfileName('');
        setNewProfileTimezone('UTC');
        setShowAddProfileForm(false);
        setSearchTerm('');
        onProfileCreated();
      }
    } catch (err) {
      console.log('create profile failed:', err);
    }
  };

  const validateDates = (startD: string, startT: string, endD: string, endT: string, tz: string) => {
    if (!startD || !endD) return true;
    
    const start = dayjs.tz(`${startD} ${startT}`, tz);
    const end = dayjs.tz(`${endD} ${endT}`, tz);
    
    return end.isAfter(start);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedProfile) {
      alert('Please select a profile from the top right dropdown');
      return;
    }

    if (selectedProfiles.length === 0 || !startDate || !endDate) {
      alert('Please fill all required fields');
      return;
    }

    const startDateTime = dayjs.tz(`${startDate} ${startTime}`, eventTimezone);
    const endDateTime = dayjs.tz(`${endDate} ${endTime}`, eventTimezone);

    if (!endDateTime.isAfter(startDateTime)) {
      alert('End date and time must be after start date and time');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profiles: selectedProfiles,
          createdBy: selectedProfile._id,
          timezone: eventTimezone,
          startDateTime: startDateTime.toISOString(),
          endDateTime: endDateTime.toISOString(),
        })
      });

      if (res.ok) {
        setSelectedProfiles([]);
        setStartDate('');
        setStartTime('09:00');
        setEndDate('');
        setEndTime('09:00');
        onEventCreated();
        alert('Event created successfully!');
      } else {
        throw new Error('Failed to create event');
      }
    } catch (err) {
      console.log('create event failed:', err);
      alert('Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (event: any) => {
    setSelectedEvent(event);
    setEditProfiles(event.profiles.map((p: any) => typeof p === 'string' ? p : p._id));
    setEditTimezone(event.timezone);
    
    const start = dayjs(event.startDateTime).tz(event.timezone);
    const end = dayjs(event.endDateTime).tz(event.timezone);
    
    setEditStartDate(start.format('YYYY-MM-DD'));
    setEditStartTime(start.format('HH:mm'));
    setEditEndDate(end.format('YYYY-MM-DD'));
    setEditEndTime(end.format('HH:mm'));
    setShowEditModal(true);
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editProfiles.length === 0 || !editStartDate || !editEndDate) {
      alert('Please fill in all required fields');
      return;
    }

    const startDateTime = dayjs.tz(`${editStartDate} ${editStartTime}`, editTimezone);
    const endDateTime = dayjs.tz(`${editEndDate} ${editEndTime}`, editTimezone);

    if (!endDateTime.isAfter(startDateTime)) {
      alert('End date and time must be after start date and time');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/events/${selectedEvent._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profiles: editProfiles,
          timezone: editTimezone,
          startDateTime: startDateTime.toISOString(),
          endDateTime: endDateTime.toISOString(),
          updatedBy: selectedProfile?.name || 'Unknown'
        })
      });

      if (res.ok) {
        setShowEditModal(false);
        setSelectedEvent(null);
        onEventCreated();
        alert('Event updated successfully!');
      } else {
        throw new Error('Failed to update event');
      }
    } catch (err) {
      console.log('update event failed:', err);
      alert('Failed to update event');
    } finally {
      setLoading(false);
    }
  };

  const openLogsModal = (event: any) => {
    setSelectedEvent(event);
    setShowLogsModal(true);
  };

  const canEditEvent = (event: any) => {
    if (!selectedProfile) return false;
    
    const creatorId = typeof event.createdBy === 'string' ? event.createdBy : event.createdBy?._id;
    if (creatorId === selectedProfile._id) return true;
    
    const isAttendee = event.profiles?.some((profile: any) => {
      const profileId = typeof profile === 'string' ? profile : profile._id;
      return profileId === selectedProfile._id;
    });
    
    return isAttendee;
  };

  const filteredEvents = selectedProfile 
    ? events.filter(event => {
        const creatorId = typeof event.createdBy === 'string' ? event.createdBy : event.createdBy?._id;
        if (creatorId === selectedProfile._id) return true;
        
        if (Array.isArray(event.profiles)) {
          return event.profiles.some((profile: any) => {
            if (typeof profile === 'string') {
              return profile === selectedProfile._id;
            }
            return profile._id === selectedProfile._id;
          });
        }
        return false;
      })
    : [];

  const filteredProfiles = profiles.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="px-8 py-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-black mb-2">Event Management</h1>
          <p className="text-gray-600">Create and manage events across multiple timezones</p>
        </div>
        <div className="relative" data-dropdown="profile">
          <div className="text-xs text-gray-500 mb-1">Current Profile (Creator)</div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowProfileDropdown(!showProfileDropdown);
              setShowAddProfileForm(false);
              setSearchTerm('');
            }}
            className="min-w-[200px] px-4 py-2.5 border border-gray-300 rounded-lg text-left bg-white hover:bg-gray-50 flex items-center justify-between"
          >
            <span className="text-black">
              {selectedProfile ? selectedProfile.name : 'Select Profile...'}
            </span>
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showProfileDropdown && (
            <div 
              className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50"
              onClick={(e) => e.stopPropagation()}
            >
              {!showAddProfileForm && (
                <div className="p-3 border-b">
                  <div className="relative">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search current profile..."
                      className="w-full px-3 py-2 pl-9 border border-gray-300 rounded-md text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <svg className="w-4 h-4 text-gray-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              )}
              
              {showAddProfileForm ? (
                <div className="p-3">
                  {selectedProfile && (
                    <div className="mb-3">
                      <div className="w-full px-4 py-3 text-left bg-purple-600 text-white rounded-md flex items-center">
                        <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <div>
                          <div className="font-medium">{selectedProfile.name}</div>
                          <div className="text-xs text-purple-100">{selectedProfile.timezone}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleCreateProfile} className="flex gap-2">
                    <input
                      type="text"
                      value={newProfileName}
                      onChange={(e) => setNewProfileName(e.target.value)}
                      className="flex-1 px-3 py-2 border-2 border-purple-500 rounded-md text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="Profile name"
                      required
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-md transition-colors text-sm"
                    >
                      Add
                    </button>
                  </form>
                  
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAddProfileForm(false);
                      setNewProfileName('');
                    }}
                    className="w-full mt-2 px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700 text-center"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div className="max-h-64 overflow-y-auto">
                    {filteredProfiles.length === 0 ? (
                      <div className="px-4 py-3 text-center text-gray-500">No profiles found</div>
                    ) : (
                      filteredProfiles.map(profile => (
                        <button
                          key={profile._id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onProfileChange(profile._id);
                            setShowProfileDropdown(false);
                            setSearchTerm('');
                          }}
                          className={`w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center justify-between transition-colors ${
                            selectedProfile?._id === profile._id ? 'bg-purple-600 text-white hover:bg-purple-700' : 'text-black'
                          }`}
                        >
                          <div className="flex items-center">
                            {selectedProfile?._id === profile._id && (
                              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            )}
                            <div>
                              <div className="font-medium">{profile.name}</div>
                              <div className={`text-xs ${selectedProfile?._id === profile._id ? 'text-purple-100' : 'text-gray-500'}`}>
                                {profile.timezone}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="border-t">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowAddProfileForm(true);
                        setSearchTerm('');
                      }}
                      className="w-full px-4 py-3 text-purple-600 hover:bg-purple-50 font-medium flex items-center justify-center transition-colors"
                    >
                      <span className="mr-2 text-lg">+</span>
                      Add Profile
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {showEditModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-[500px] max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-black">Edit Event</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleUpdateEvent} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-black mb-2">
                  Profiles
                </label>
                <div className="border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto">
                  {profiles.map(profile => (
                    <label
                      key={profile._id}
                      className="flex items-center py-1 cursor-pointer hover:bg-gray-50"
                    >
                      <input
                        type="checkbox"
                        checked={editProfiles.includes(profile._id)}
                        onChange={() => handleEditProfileSelect(profile._id)}
                        className="mr-2"
                      />
                      <span className="text-sm text-black">{profile.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-black mb-2">
                  Timezone
                </label>
                <select
                  value={editTimezone}
                  onChange={(e) => setEditTimezone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-black focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {TIMEZONES.map(tz => (
                    <option key={tz.value} value={tz.value}>{tz.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-black mb-2">
                  Start Date & Time
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-black focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                  <input
                    type="time"
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-black focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-black mb-2">
                  End Date & Time
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={editEndDate}
                    onChange={(e) => setEditEndDate(e.target.value)}
                    min={editStartDate}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-black focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                  <input
                    type="time"
                    value={editEndTime}
                    onChange={(e) => setEditEndTime(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-black focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
                {!validateDates(editStartDate, editStartTime, editEndDate, editEndTime, editTimezone) && (
                  <p className="text-red-600 text-sm mt-1">
                    End date and time must be after start date and time
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-black hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !validateDates(editStartDate, editStartTime, editEndDate, editEndTime, editTimezone)}
                  className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Update Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showLogsModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-[600px] max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-black">Event Update History</h3>
              <button
                onClick={() => setShowLogsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              {!selectedEvent.updateLogs || selectedEvent.updateLogs.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No update history available</p>
              ) : (
                selectedEvent.updateLogs.slice().reverse().map((log: any, index: number) => {
                  const getProfileNames = (profileIds: any[]) => {
                    if (!Array.isArray(profileIds)) return '';
                    return profileIds.map((id: any) => {
                      const profileId = typeof id === 'string' ? id : id._id || id;
                      const profile = profiles.find(p => p._id === profileId);
                      return profile ? profile.name : profileId;
                    }).join(', ');
                  };

                  return (
                    <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                      <div className="flex items-center text-xs text-gray-500 mb-2">
                        <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {dayjs(log.timestamp).format('MMM DD, YYYY [at] hh:mm A')}
                      </div>

                      <div className="text-sm text-gray-700">
                        {log.field === 'profiles' ? (
                          <>
                            <span className="font-medium">Profiles changed to: </span>
                            <span>{getProfileNames(log.newValue)}</span>
                          </>
                        ) : log.field === 'startDateTime' ? (
                          <>
                            <span className="font-medium">Start date/time updated</span>
                          </>
                        ) : log.field === 'endDateTime' ? (
                          <>
                            <span className="font-medium">End date/time updated</span>
                          </>
                        ) : log.field === 'timezone' ? (
                          <>
                            <span className="font-medium">Timezone updated</span>
                          </>
                        ) : (
                          <>
                            <span className="font-medium capitalize">{log.field.replace(/([A-Z])/g, ' $1').toLowerCase().trim()} updated</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <button
              onClick={() => setShowLogsModal(false)}
              className="w-full mt-4 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-black rounded-md font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6 p-6">
        <div className="p-6 bg-white rounded-xl">
          <h2 className="text-xl font-semibold text-black mb-6">Create Event</h2>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-black mb-2">
                Profiles
              </label>
              <div className="relative" data-dropdown="selector">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowProfileSelector(!showProfileSelector);
                  }}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-left bg-white hover:bg-gray-100 flex items-center justify-between"
                >
                  <span className={selectedProfiles.length === 0 ? 'text-gray-400' : 'text-black'}>
                    {selectedProfiles.length === 0 
                      ? 'Select profiles...' 
                      : `${selectedProfiles.length} profile(s) selected`}
                  </span>
                  <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showProfileSelector && (
                  <div 
                    className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {profiles.length === 0 ? (
                      <div className="px-4 py-3 text-center text-gray-500">
                        No profiles available. Add a profile first.
                      </div>
                    ) : (
                      profiles.map(profile => (
                        <label
                          key={profile._id}
                          className="flex items-center px-4 py-2.5 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={selectedProfiles.includes(profile._id)}
                            onChange={() => handleProfileSelect(profile._id)}
                            className="mr-3 w-4 h-4 text-purple-600 focus:ring-purple-500"
                          />
                          <div className="flex-1">
                            <div className="text-sm font-medium text-black">{profile.name}</div>
                            <div className="text-xs text-gray-500">{profile.timezone}</div>
                          </div>
                          {selectedProfiles.includes(profile._id) && (
                            <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </label>
                      ))
                    )}
                  </div>
                )}
              </div>

              {selectedProfiles.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedProfiles.map(profileId => {
                    const profile = profiles.find(p => p._id === profileId);
                    return profile ? (
                      <span
                        key={profileId}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800"
                      >
                        {profile.name}
                        <button
                          type="button"
                          onClick={() => handleProfileSelect(profileId)}
                          className="ml-2 text-purple-600 hover:text-purple-800"
                        >
                          ×
                        </button>
                      </span>
                    ) : null;
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-2">
                Timezone
              </label>
              <select
                value={eventTimezone}
                onChange={(e) => setEventTimezone(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
              >
                {TIMEZONES.map(tz => (
                  <option key={tz.value} value={tz.value}>{tz.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-2">
                Start Date & Time
              </label>
              <div className="flex gap-3">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="px-3 py-2.5 border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-2">
                End Date & Time
              </label>
              <div className="flex gap-3">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate}
                  className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="px-3 py-2.5 border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
              {startDate && endDate && !validateDates(startDate, startTime, endDate, endTime, eventTimezone) && (
                <p className="text-red-600 text-sm mt-1">
                  End date and time must be after start date and time
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !validateDates(startDate, startTime, endDate, endTime, eventTimezone)}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mt-6"
            >
              <span className="mr-2 text-lg">+</span>
              {loading ? 'Creating...' : 'Create Event'}
            </button>
          </form>
        </div>

        <div className="p-6 bg-white rounded-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-black">Events</h2>
          </div>

          {selectedProfile ? (
            <>
              <div className="mb-6">
                <label className="block text-sm font-medium text-black mb-2">
                  View in Timezone
                </label>
                <select
                  value={viewTimezone}
                  onChange={(e) => setViewTimezone(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                >
                  {TIMEZONES.map(tz => (
                    <option key={tz.value} value={tz.value}>{tz.label}</option>
                  ))}
                </select>
              </div>

              {filteredEvents.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-gray-400 text-lg">
                    No events found for {selectedProfile.name}
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                  {filteredEvents.map(event => (
                    <div key={event._id} className="border border-gray-200 rounded-lg p-4 bg-white">
                      <div className="flex items-center mb-3 text-gray-600">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <span className="text-sm">
                          {event.profiles?.map((profileItem: any) => {
                            if (typeof profileItem === 'string') {
                              const profile = profiles.find(p => p._id === profileItem);
                              return profile ? profile.name : profileItem;
                            }
                            return profileItem.name || profileItem._id;
                          }).join(', ')}
                        </span>
                      </div>

                      <div className="flex items-center mb-2 text-gray-700">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <div>
                          <div className="text-sm font-medium">Start: {dayjs(event.startDateTime).tz(viewTimezone).format('MMM DD, YYYY')}</div>
                          <div className="flex items-center text-xs text-gray-500">
                            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {dayjs(event.startDateTime).tz(viewTimezone).format('h:mm A')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center mb-3 text-gray-700">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <div>
                          <div className="text-sm font-medium">End: {dayjs(event.endDateTime).tz(viewTimezone).format('MMM DD, YYYY')}</div>
                          <div className="flex items-center text-xs text-gray-500">
                            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {dayjs(event.endDateTime).tz(viewTimezone).format('h:mm A')}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-gray-400 space-y-0.5 mb-3">
                        <div>Created: {dayjs(event.createdAt).format('MMM DD, YYYY [at] hh:mm A')}</div>
                        <div>Updated: {dayjs(event.updatedAt).format('MMM DD, YYYY [at] hh:mm A')}</div>
                      </div>

                      {canEditEvent(event) && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => openEditModal(event)}
                            className="flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-sm font-medium transition-colors"
                          >
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Edit
                          </button>
                          <button
                            onClick={() => openLogsModal(event)}
                            className="flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-sm font-medium transition-colors"
                          >
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            View Logs
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <p className="text-gray-400 text-lg">
                Please select a profile from the top right dropdown
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}