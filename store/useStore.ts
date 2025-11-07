import { create } from 'zustand';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

interface Profile {
  _id: string;
  name: string;
  timezone: string;
  createdAt: string;
}

interface Event {
  _id: string;
  profiles: string[];
  timezone: string;
  startDateTime: string;
  endDateTime: string;
  createdAt: string;
  updatedAt: string;
  updateLogs?: any[];
}

interface Store {
  profiles: Profile[];
  events: Event[];
  selectedProfile: Profile | null;
  setProfiles: (profiles: Profile[]) => void;
  setEvents: (events: Event[]) => void;
  setSelectedProfile: (profile: Profile | null) => void;
}

export const useStore = create<Store>((set) => ({
  profiles: [],
  events: [],
  selectedProfile: null,
  setProfiles: (profiles) => set({ profiles: profiles || [] }),
  setEvents: (events) => set({ events: events || [] }),
  setSelectedProfile: (profile) => set({ selectedProfile: profile })
}));