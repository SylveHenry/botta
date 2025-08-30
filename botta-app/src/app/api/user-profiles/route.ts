import { NextRequest, NextResponse } from 'next/server';
import { saveUserProfile, getRandomUserProfiles, getAllUserProfiles, getUserProfilesCount } from '../../lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { twitterId, username, profilePicture, profileLink } = body;

    if (!twitterId || !username || !profilePicture || !profileLink) {
      return NextResponse.json(
        { error: 'Missing required fields: twitterId, username, profilePicture, profileLink' },
        { status: 400 }
      );
    }

    // Save or update user profile
    const savedProfile = await saveUserProfile({
      twitterId,
      username,
      profilePicture,
      profileLink
    });

    return NextResponse.json({
      success: true,
      profile: savedProfile
    });
  } catch (error) {
    console.error('Error saving user profile:', error);
    return NextResponse.json(
      { error: 'Failed to save user profile' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const count = searchParams.get('count');

    if (type === 'random') {
      const profileCount = count ? parseInt(count) : 50;
      const profiles = await getRandomUserProfiles(profileCount);
      return NextResponse.json({
        success: true,
        profiles,
        count: profiles.length
      });
    } else if (type === 'all') {
      const profiles = await getAllUserProfiles();
      return NextResponse.json({
        success: true,
        profiles,
        count: profiles.length
      });
    } else if (type === 'count') {
      const totalCount = await getUserProfilesCount();
      return NextResponse.json({
        success: true,
        count: totalCount
      });
    } else {
      // Default: return random 50 profiles
      const profiles = await getRandomUserProfiles(50);
      return NextResponse.json({
        success: true,
        profiles,
        count: profiles.length
      });
    }
  } catch (error) {
    console.error('Error fetching user profiles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user profiles' },
      { status: 500 }
    );
  }
}