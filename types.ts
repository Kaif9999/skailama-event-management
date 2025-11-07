export interface Event {
    _id: string;
    title: string;
    description: string;
    date: string;
    profileId: string;
  }
  
  export interface Profile {
    _id: string;
    name: string;
  }