import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Profile from '@/lib/models/Profile';
import Event from '@/lib/models/Event';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const profileId = searchParams.get('profileId');

    let query = {};
    if(profileId) {
      query = { 
        $or: [
          { profiles: profileId },
          { createdBy: profileId }
        ]
      };
    }

    const events = await Event.find(query)
      .populate('profiles')
      .sort({ startDateTime: 1 });
    
    const populated = await Promise.all(
      events.map(async(event) => {
        if(event.createdBy) {
          await event.populate('createdBy');
        }
        return event;
      })
    );
      
    return NextResponse.json(populated);
  } catch(err) {
    console.log('get events error:', err);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const body = await request.json();
    const { profiles, timezone, startDateTime, endDateTime, createdBy } = body;

    if(!profiles?.length || !startDateTime || !endDateTime || !createdBy) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const event = new Event({
      profiles,
      createdBy,
      timezone,
      startDateTime: new Date(startDateTime),
      endDateTime: new Date(endDateTime),
      updateLogs: []
    });

    await event.save();
    const created = await Event.findById(event._id)
      .populate('profiles')
      .populate('createdBy');
    
    return NextResponse.json(created, { status: 201 });
  } catch(err) {
    console.log('create event failed:', err);
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}