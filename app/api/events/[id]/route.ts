import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Profile from '@/lib/models/Profile';
import Event from '@/lib/models/Event';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const { profiles, timezone, startDateTime, endDateTime, updatedBy } = body;

    const event = await Event.findById(id).populate('profiles');
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const logs = [];
    const updates: any = {};

    if (profiles && JSON.stringify(profiles.sort()) !== JSON.stringify(event.profiles.map((p: any) => p._id.toString()).sort())) {
      logs.push({
        field: 'profiles',
        previousValue: event.profiles.map((p: any) => p._id),
        newValue: profiles,
        timestamp: new Date(),
        timezone,
        updatedBy
      });
      updates.profiles = profiles;
    }

    if (timezone && timezone !== event.timezone) {
      logs.push({
        field: 'timezone',
        previousValue: event.timezone,
        newValue: timezone,
        timestamp: new Date(),
        timezone,
        updatedBy
      });
      updates.timezone = timezone;
    }

    if (startDateTime && new Date(startDateTime).getTime() !== event.startDateTime.getTime()) {
      logs.push({
        field: 'startDateTime',
        previousValue: event.startDateTime,
        newValue: new Date(startDateTime),
        timestamp: new Date(),
        timezone,
        updatedBy
      });
      updates.startDateTime = new Date(startDateTime);
    }

    if (endDateTime && new Date(endDateTime).getTime() !== event.endDateTime.getTime()) {
      logs.push({
        field: 'endDateTime',
        previousValue: event.endDateTime,
        newValue: new Date(endDateTime),
        timestamp: new Date(),
        timezone,
        updatedBy
      });
      updates.endDateTime = new Date(endDateTime);
    }

    const updated = await Event.findByIdAndUpdate(
      id,
      {
        ...updates,
        $push: { updateLogs: { $each: logs } }
      },
      { new: true, runValidators: false }
    );

    const result = await Event.findById(updated._id)
      .populate('profiles')
      .populate('createdBy');

    return NextResponse.json(result);
  } catch (err) {
    console.log('update event failed:', err);
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;

    const event = await Event.findByIdAndDelete(id);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Event deleted' });
  } catch (err) {
    console.log('delete event failed:', err);
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  }
}