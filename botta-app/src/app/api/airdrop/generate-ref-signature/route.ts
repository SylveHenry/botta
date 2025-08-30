import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import crypto from 'crypto';
import { detectBotWithCaptcha, validateApiRequest, validateCaptcha } from '../../../utils/botDetection';

// Account ID hashing function
function hashAccountId(platform: string, accountId: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(`${platform}${accountId}`));
}

// Generate secure random nonce
function generateNonce(): string {
  return '0x' + crypto.randomBytes(32).toString('hex');
}

// Validate account ID format
function validateAccountId(platform: string, accountId: string): boolean {
  if (platform === 'twitter') {
    // Twitter account IDs should be numeric strings
    return /^\d+$/.test(accountId);
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    // Enhanced bot detection with CAPTCHA integration
    const botDetection = await detectBotWithCaptcha(request, true);
    
    if (botDetection.isBot) {
      console.log(`[SECURITY] Bot detected in generate-ref-signature: ${botDetection.reason} (confidence: ${botDetection.confidence})`);
      
      // If CAPTCHA is required, return specific error
      if (botDetection.requiresCaptcha) {
        return NextResponse.json(
          { 
            error: 'CAPTCHA verification required',
            requiresCaptcha: true,
            reason: botDetection.reason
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

    // Create message hash for signing (must match contract's refClaim encoding)
    // Note: refClaim uses REF_CLAIM_TYPE instead of refAccountId
    const messageHash = ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ['address', 'bytes32', 'uint256', 'bytes32', 'uint256', 'uint256', 'string'],
        [
          walletAddress,
          hashedAccountId,
          tokenAmountWei,
          nonce,
          creationTimestamp,
          expirationTimestamp,
          'refClaim' // REF_CLAIM_TYPE constant from contract
        ]
      )
    );

    // Sign the message hash
    const signature = await signerWallet.signMessage(ethers.getBytes(messageHash));

    // Log the signature generation (for monitoring)
    console.log('RefClaim signature generated:', {
      platform,
      accountId: accountId.substring(0, 8) + '...', // Partial ID for privacy
      walletAddress,
      tokenAmount,
      captchaUsed: !!turnstileToken,
      timestamp: new Date().toISOString()
    });

    // Return the refClaim parameters
    return NextResponse.json({
      success: true,
      refClaimData: {
        accountId: hashedAccountId,
        amount: tokenAmountWei.toString(),
        nonce,
        creationTimestamp,
        expirationTimestamp,
        signature
      },
      metadata: {
        platform,
        originalAccountId: accountId,
        tokenAmount,
        expiresAt: new Date(expirationTimestamp * 1000).toISOString()
      }
    });

  } catch (error) {
    console.error('Error generating refClaim signature:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}