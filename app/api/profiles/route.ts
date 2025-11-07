import { NextResponse, NextRequest } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Profile from '@/lib/models/Profile';

export async function GET() {
  try {
    await dbConnect();
    const profiles = await Profile.find({}).sort({ createdAt: -1 });
    return NextResponse.json(profiles);
  } catch (err) {
    console.log('get profiles error:', err);
    return NextResponse.json({ error: 'Failed to fetch profiles' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const { name, timezone } = await request.json();

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const profile = new Profile({
      name: name.trim(),
      timezone: timezone || 'UTC'
    });

    await profile.save();
    return NextResponse.json(profile, { status: 201 });
  } catch (err) {
    console.log('create profile failed:', err);
    return NextResponse.json({ error: 'Failed to create profile' }, { status: 500 });
  }
}