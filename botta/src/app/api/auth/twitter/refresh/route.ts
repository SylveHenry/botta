import { NextRequest, NextResponse } from 'next/server';
import { saveUserProfile } from '../../../../lib/mongodb';
import { detectBot, validateApiRequest } from '../../../../utils/botDetection';

export async function POST(request: NextRequest) {
  try {
    // Bot detection
    const botDetection = detectBot(request);
    if (botDetection.isBot) {
      console.log(`[SECURITY] Bot detected in twitter refresh: ${botDetection.reason} (confidence: ${botDetection.confidence})`);
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Validate API request structure
    const apiValidation = validateApiRequest(request);
    if (!apiValidation.valid) {
      console.log(`[SECURITY] Invalid API request: ${apiValidation.reason}`);
      return NextResponse.json(
        { error: 'Invalid request format' },
        { status: 400 }
      );
    }

    const { accessToken } = await request.json();

    if (!accessToken) {
      return NextResponse.json({ error: 'Access token is required' }, { status: 400 });
    }

    // Fetch user data with expanded fields using OAuth access token
    const userResponse = await fetch('https://api.twitter.com/2/users/me?user.fields=id,username,created_at,verified,verified_type,public_metrics,profile_image_url', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!userResponse.ok) {
      const errorData = await userResponse.text();
      console.error('User data fetch failed:', errorData);
      return NextResponse.json({ error: 'Failed to fetch user data' }, { status: 400 });
    }

    const userData = await userResponse.json();
    const user = userData.data;

    // Calculate account age
    const createdAt = new Date(user.created_at);
    const now = new Date();
    const ageInMs = now.getTime() - createdAt.getTime();
    const ageInYears = Math.floor(ageInMs / (1000 * 60 * 60 * 24 * 365));
    const ageInMonths = Math.floor((ageInMs % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24 * 30));

    // Update user profile in MongoDB for Botta Wall
    try {
      const profilePicture = user.profile_image_url ? user.profile_image_url.replace('_normal', '_400x400') : '';
      const profileLink = `https://twitter.com/${user.username}`;
      
      await saveUserProfile({
        twitterId: user.id,
        username: user.username,
        profilePicture,
        profileLink
      });
      
      console.log(`[DEBUG] Updated user profile for Botta Wall: ${user.username}`);
    } catch (error) {
      console.error('[DEBUG] Error updating user profile in MongoDB:', error);
      // Don't fail the refresh process if profile saving fails
    }

    const responseData = {
      id: user.id,
      username: user.username,
      createdAt: user.created_at,
      verified: user.verified || false,
      verifiedType: user.verified_type || null,
      accountAge: {
        years: ageInYears,
        months: ageInMonths,
        formatted: `${ageInYears} years and ${ageInMonths} months old`
      },
      publicMetrics: {
        followersCount: user.public_metrics?.followers_count || 0,
        followingCount: user.public_metrics?.following_count || 0,
        tweetCount: user.public_metrics?.tweet_count || 0,
        listedCount: user.public_metrics?.listed_count || 0,
      }
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Twitter refresh error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}