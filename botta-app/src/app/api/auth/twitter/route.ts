import { NextRequest, NextResponse } from 'next/server';
import { validateCodeVerifier } from '../../utils/pkce';
import { detectBot, validateApiRequest } from '../../../utils/botDetection';
import { saveUserProfile } from '../../../lib/mongodb';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    // Bot detection
    const botDetection = detectBot(request);
    if (botDetection.isBot) {
      console.log(`[SECURITY] Bot detected in twitter auth: ${botDetection.reason} (confidence: ${botDetection.confidence})`);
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

    const { code, codeVerifier } = await request.json();

    if (!code) {
      return NextResponse.json({ error: 'Authorization code is required' }, { status: 400 });
    }

    if (!codeVerifier) {
      return NextResponse.json({ error: 'PKCE code verifier is required' }, { status: 400 });
    }

    // Validate code verifier format
    if (!validateCodeVerifier(codeVerifier)) {
      return NextResponse.json({ error: 'Invalid PKCE code verifier format' }, { status: 400 });
    }

    // Check for required environment variables
    const clientId = process.env.NEXT_PUBLIC_TWITTER_CLIENT_ID;
    const clientSecret = process.env.TWITTER_CLIENT_SECRET;
    const redirectUri = process.env.NEXT_PUBLIC_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      console.error('Missing Twitter environment variables:', {
        hasClientId: !!clientId,
        hasClientSecret: !!clientSecret,
        hasRedirectUri: !!redirectUri
      });
      return NextResponse.json({ 
        error: 'Twitter authentication is not properly configured. Please check environment variables.' 
      }, { status: 500 });
    }

    // Exchange code for access token
    const tokenResponse = await fetch('https://api.twitter.com/2/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        code,
        grant_type: 'authorization_code',
        client_id: clientId,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier, // Using proper PKCE code verifier
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('Token exchange failed:', errorData);
      return NextResponse.json({ error: 'Failed to exchange code for token' }, { status: 400 });
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Fetch user data with expanded fields including profile image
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

    // Fetch Kaito yaps data
    let kaitoMembership = false;
    let kaitoYapsCount = 0;
    
    try {
      console.log(`[DEBUG] Fetching Kaito data for username: ${user.username}`);
      
      const kaitoResponse = await fetch(`https://api.kaito.ai/api/v1/yaps?username=${encodeURIComponent(user.username)}`);
      console.log(`[DEBUG] Kaito API Response Status: ${kaitoResponse.status}`);
      
      if (kaitoResponse.status === 200) {
        const kaitoData = await kaitoResponse.json();
        console.log(`[DEBUG] Kaito API Response Data:`, kaitoData);
        // Status 200 means user is a Kaito member
        kaitoMembership = true;
        kaitoYapsCount = Math.floor(kaitoData.yaps_all || 0);
      } else if (kaitoResponse.status === 203) {
        // Status 203 means non-member or user not found
        console.log(`[DEBUG] Kaito API 203 - Non-member or user not found`);
        kaitoMembership = false;
        kaitoYapsCount = 0;
      } else {
        // Other status codes - treat as non-member
        console.log(`[DEBUG] Kaito API ${kaitoResponse.status} - Treating as non-member`);
        kaitoMembership = false;
        kaitoYapsCount = 0;
      }
    } catch (error) {
      console.error('[DEBUG] Error fetching Kaito yaps data:', error);
      kaitoMembership = false;
      kaitoYapsCount = 0;
    }

    // Hash account ID for contract interaction
    const platformPrefix = 'twitter';
    const rawString = `${platformPrefix}${user.id}`;
    const hashedAccountId = '0x' + crypto.createHash('sha256').update(rawString).digest('hex');

    // Save user profile to MongoDB for Botta Wall
    try {
      const profilePicture = user.profile_image_url ? user.profile_image_url.replace('_normal', '_400x400') : '';
      const profileLink = `https://twitter.com/${user.username}`;
      
      await saveUserProfile({
        twitterId: user.id,
        username: user.username,
        profilePicture,
        profileLink
      });
      
      console.log(`[DEBUG] Saved user profile for Botta Wall: ${user.username}`);
    } catch (error) {
      console.error('[DEBUG] Error saving user profile to MongoDB:', error);
      // Don't fail the auth process if profile saving fails
    }

    const responseData = {
      id: user.id,
      username: user.username,
      createdAt: user.created_at,
      verified: user.verified || false,
      verifiedType: user.verified_type || null,
      publicMetrics: {
        followersCount: user.public_metrics?.followers_count || 0,
        followingCount: user.public_metrics?.following_count || 0,
        tweetCount: user.public_metrics?.tweet_count || 0,
        listedCount: user.public_metrics?.listed_count || 0,
      },
      accountAge: {
        years: ageInYears,
        months: ageInMonths,
        formatted: `${ageInYears} years and ${ageInMonths} months old`
      },
      kaitoMembership,
      kaitoYapsCount,
      hashedAccountId,
      accessToken // Include access token for refresh functionality
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Twitter OAuth error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}