'use client';

import { useEffect } from 'react';
import { useStore } from '@/store/useStore';
import EventManager from '@/components/EventManager';

export default function Home() {
  const { profiles, events, selectedProfile, setProfiles, setEvents, setSelectedProfile } = useStore();

  useEffect(() => {
    fetchProfiles();
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [selectedProfile]);

  const fetchProfiles = async () => {
    try {
      const response = await fetch('/api/profiles');
      const data = await response.json();
      setProfiles(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch profiles:', error);
      setProfiles([]);
    }
  };

  const fetchEvents = async () => {
    try {
      const url = selectedProfile ? `/api/events?profileId=${selectedProfile._id}` : '/api/events';
      const response = await fetch(url);
      const data = await response.json();
      setEvents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      setEvents([]);
    }
  };

  const handleProfileChange = (profileId: string) => {
    const profile = profiles.find(p => p._id === profileId);
    setSelectedProfile(profile || null);
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-7xl mx-auto px-6">
        <EventManager 
          profiles={Array.isArray(profiles) ? profiles : []}
          events={Array.isArray(events) ? events : []}
          selectedProfile={selectedProfile}
          onProfileChange={handleProfileChange}
          onEventCreated={fetchEvents}
          onProfileCreated={fetchProfiles}
        />
      </div>
    </div>
  );
}
