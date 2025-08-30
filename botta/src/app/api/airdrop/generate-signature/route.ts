import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import crypto from 'crypto';
import { detectBotWithCaptcha, validateApiRequest, validateCaptcha } from '../../../utils/botDetection';

// Account ID hashing function
function hashAccountId(platform: string, accountId: string): string {
  const platformPrefix = platform.toLowerCase();
  const rawString = `${platformPrefix}${accountId}`;
  return '0x' + crypto.createHash('sha256').update(rawString).digest('hex');
}

// Generate secure random nonce
function generateNonce(): string {
  return '0x' + crypto.randomBytes(32).toString('hex');
}

// Validate platform and account ID format
function validateAccountId(platform: string, accountId: string): boolean {
  switch (platform.toLowerCase()) {
    case 'twitter':
      return /^\d{1,20}$/.test(accountId); // Twitter user IDs
    default:
      return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Enhanced bot detection with CAPTCHA integration
    const botDetection = await detectBotWithCaptcha(request, true);
    
    if (botDetection.isBot) {
      console.log(`[SECURITY] Bot detected in generate-signature: ${botDetection.reason} (confidence: ${botDetection.confidence})`);
      
      // If CAPTCHA is required, return specific error
      if (botDetection.requiresCaptcha) {
        return NextResponse.json(
          { 
            error: 'CAPTCHA verification required',
            requiresCaptcha: true,
            reason: 'Suspicious activity detected'
          },
          { status: 429 }
        );
      }
      
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }
    
    // If bot detection suggests CAPTCHA is needed
    if (botDetection.requiresCaptcha) {
      // Try to validate CAPTCHA
      const captchaResult = await validateCaptcha(request);
      if (!captchaResult.isValid) {
        console.log(`[SECURITY] CAPTCHA validation failed: ${captchaResult.reason}`);
        return NextResponse.json(
          {
            error: 'CAPTCHA verification failed',
            requiresCaptcha: true,
            reason: captchaResult.reason
          },
          { status: 429 }
        );
      }
      console.log('[SECURITY] CAPTCHA validation passed for suspicious request');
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

    const { 
      walletAddress, 
      platform, 
      accountId, 
      tokenAmount,
      refAccountId, // Referrer account ID (optional)
      turnstileToken, // CAPTCHA token (optional)
    } = await request.json();

    // Validate required fields
    if (!walletAddress || !platform || !accountId || !tokenAmount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate wallet address format
    if (!ethers.isAddress(walletAddress)) {
      return NextResponse.json(
        { error: 'Invalid wallet address' },
        { status: 400 }
      );
    }

    // Validate account ID format
    if (!validateAccountId(platform, accountId)) {
      return NextResponse.json(
        { error: `Invalid ${platform} account ID format` },
        { status: 400 }
      );
    }

    // Validate token amount (must be positive)
    if (tokenAmount <= 0) {
      return NextResponse.json(
        { error: 'Token amount must be greater than 0' },
        { status: 400 }
      );
    }

    // Get signer private key from environment
    const signerPrivateKey = process.env.SIGNER_PRIVATE_KEY;
    if (!signerPrivateKey) {
      console.error('SIGNER_PRIVATE_KEY not configured');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Create wallet instance for signing
    const signerWallet = new ethers.Wallet(signerPrivateKey);

    // Hash the account ID according to the specified scheme
    const hashedAccountId = hashAccountId(platform, accountId);

    // Generate nonce and timestamps
    const nonce = generateNonce();
    const creationTimestamp = Math.floor(Date.now() / 1000);
    const expirationTimestamp = creationTimestamp + (10 * 60); // 10 minutes

    // Convert token amount to wei (assuming 18 decimals)
    const tokenAmountWei = ethers.parseUnits(tokenAmount.toString(), 18);

    // Hash the referrer account ID if provided
    const hashedRefAccountId = refAccountId ? hashAccountId(platform, refAccountId) : hashAccountId('twitter', '1370796099213082630');

    // Create message hash for signing (must match contract's encoding)
    const messageHash = ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ['address', 'bytes32', 'uint256', 'bytes32', 'uint256', 'uint256', 'bytes32'],
        [
          walletAddress,
          hashedAccountId,
          tokenAmountWei,
          nonce,
          creationTimestamp,
          expirationTimestamp,
          hashedRefAccountId
        ]
      )
    );

    // Sign the message hash
    const signature = await signerWallet.signMessage(ethers.getBytes(messageHash));

    // Log the signature generation (for monitoring)
    console.log('Signature generated:', {
      platform,
      accountId: accountId.substring(0, 8) + '...', // Partial ID for privacy
      walletAddress,
      tokenAmount,
      captchaUsed: !!turnstileToken,
      timestamp: new Date().toISOString()
    });

    // Return the claim parameters
    return NextResponse.json({
      success: true,
      claimData: {
        accountId: hashedAccountId,
        amount: tokenAmountWei.toString(),
        nonce,
        creationTimestamp,
        expirationTimestamp,
        refAccountId: hashedRefAccountId,
        signature
      },
      metadata: {
        platform,
        originalAccountId: accountId,
        tokenAmount,
        refAccountId: refAccountId || null,
        expiresAt: new Date(expirationTimestamp * 1000).toISOString()
      }
    });

  } catch (error) {
    console.error('Error generating signature:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET endpoint to check if account ID is already used
export async function GET(request: NextRequest) {
  try {
    // Enhanced bot detection for GET requests (less strict)
    const botDetection = await detectBotWithCaptcha(request, false);
    if (botDetection.isBot) {
      console.log(`[SECURITY] Bot detected in generate-signature GET: ${botDetection.reason} (confidence: ${botDetection.confidence})`);
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const platform = searchParams.get('platform');
    const accountId = searchParams.get('accountId');

    if (!platform || !accountId) {
      return NextResponse.json(
        { error: 'Missing platform or accountId parameter' },
        { status: 400 }
      );
    }

    // Hash the account ID
    const hashedAccountId = hashAccountId(platform, accountId);

    // For now, return false since we're not using a database
    // In a full implementation, you would check against your database here
    return NextResponse.json({
      isUsed: false,
      hashedAccountId
    });

  } catch (error) {
    console.error('Error checking account ID usage:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}