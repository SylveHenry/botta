import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import AirdropVaultABI from '../../../../../abi/AirdropVault.json';
import { getDeploymentConfig } from '../../../utils/deploymentConfig';
import { detectBot, validateApiRequest } from '../../../utils/botDetection';

export async function POST(request: NextRequest) {
  try {
    // Bot detection
    const botDetection = detectBot(request);
    if (botDetection.isBot) {
      console.log(`[SECURITY] Bot detected in validate-claim: ${botDetection.reason} (confidence: ${botDetection.confidence})`);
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

    const { 
      walletAddress,
      accountId,
      amount,
      nonce,
      creationTimestamp,
      expirationTimestamp,
      refAccountId, // eslint-disable-line @typescript-eslint/no-unused-vars
      signature
    } = await request.json();

    // Validate required fields (refAccountId is optional)
    if (!walletAddress || !accountId || !amount || !nonce || !creationTimestamp || !expirationTimestamp || !signature) {
      return NextResponse.json(
        { error: 'Missing required claim parameters' },
        { status: 400 }
      );
    }

    // Get deployment configuration
    const deploymentConfig = getDeploymentConfig();
    const contractAddress = deploymentConfig.airdropVaultAddress;
    const rpcUrl = deploymentConfig.rpcUrl;
    
    if (!contractAddress) {
      return NextResponse.json(
        { error: 'Contract address not configured' },
        { status: 500 }
      );
    }

    if (!rpcUrl) {
      return NextResponse.json({ error: 'RPC URL not configured' }, { status: 500 });
    }
    
    // Create provider and contract instance
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, AirdropVaultABI, provider);

    // Validate wallet address
    if (!ethers.isAddress(walletAddress)) {
      return NextResponse.json(
        { error: 'Invalid wallet address' },
        { status: 400 }
      );
    }

    // Check current timestamp
    const currentTimestamp = Math.floor(Date.now() / 1000);
    
    // Validate timestamps
    if (currentTimestamp > expirationTimestamp) {
      return NextResponse.json({
        valid: false,
        error: 'Signature has expired',
        canRefund: true
      });
    }

    if (creationTimestamp > currentTimestamp) {
      return NextResponse.json({
        valid: false,
        error: 'Signature creation time is in the future',
        canRefund: true
      });
    }

    try {
      // Check if account ID is already used
      const isAccountIdUsed = await contract.isAccountIdUsed(accountId);
      if (isAccountIdUsed) {
        return NextResponse.json({
          valid: false,
          error: 'Account ID already used globally',
          canRefund: false // No refund for reused account IDs
        });
      }

      // Check if nonce is already used
      const isNonceUsed = await contract.isNonceUsed(walletAddress, accountId, nonce);
      if (isNonceUsed) {
        return NextResponse.json({
          valid: false,
          error: 'Nonce already used',
          canRefund: false // No refund for reused nonces
        });
      }

      // Check contract token balance
      const contractBalance = await contract.getContractBalance();
      if (contractBalance < BigInt(amount)) {
        return NextResponse.json({
          valid: false,
          error: 'Insufficient contract token balance',
          canRefund: true
        });
      }

      // Get claiming fee
      const claimingFee = await contract.getClaimingFee();

      // Check if contract is paused
      const isPaused = await contract.paused();
      if (isPaused) {
        return NextResponse.json({
          valid: false,
          error: 'Contract is currently paused',
          canRefund: true
        });
      }

      // Validate signature timestamps against contract settings
      const [individualDuration, globalMaxDuration] = await contract.getExpirationSettings();
      
      if (expirationTimestamp > creationTimestamp + Number(individualDuration)) {
        return NextResponse.json({
          valid: false,
          error: 'Individual expiration exceeds limit',
          canRefund: true
        });
      }

      if (expirationTimestamp > creationTimestamp + Number(globalMaxDuration)) {
        return NextResponse.json({
          valid: false,
          error: 'Signature exceeds global maximum duration',
          canRefund: true
        });
      }

      // If all validations pass
      return NextResponse.json({
        valid: true,
        claimingFee: claimingFee.toString(),
        contractBalance: contractBalance.toString(),
        message: 'Claim is valid and ready for execution'
      });

    } catch (contractError) {
      console.error('Contract interaction error:', contractError);
      return NextResponse.json({
        valid: false,
        error: 'Unable to validate against contract',
        canRefund: true
      });
    }

  } catch (error) {
    console.error('Error validating claim:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET endpoint to check claim status
export async function GET(request: NextRequest) {
  try {
    // Bot detection
    const botDetection = detectBot(request);
    if (botDetection.isBot) {
      console.log(`[SECURITY] Bot detected in validate-claim GET: ${botDetection.reason} (confidence: ${botDetection.confidence})`);
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get('walletAddress');
    const accountId = searchParams.get('accountId');

    if (!walletAddress || !accountId) {
      return NextResponse.json(
        { error: 'Missing walletAddress or accountId parameter' },
        { status: 400 }
      );
    }

    // Get deployment configuration
    const deploymentConfig = getDeploymentConfig();
    const contractAddress = deploymentConfig.airdropVaultAddress;
    const rpcUrl = deploymentConfig.rpcUrl;
    
    if (!contractAddress) {
      return NextResponse.json(
        { error: 'Contract address not configured' },
        { status: 500 }
      );
    }

    if (!rpcUrl) {
      return NextResponse.json({ error: 'RPC URL not configured' }, { status: 500 });
    }
    
    // Create provider and contract instance
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, AirdropVaultABI, provider);

    try {
      // Check if account ID is already used
      const isAccountIdUsed = await contract.isAccountIdUsed(accountId);
      
      // Get claiming fee
      const claimingFee = await contract.getClaimingFee();
      
      // Get contract balance
      const contractBalance = await contract.getContractBalance();
      
      // Check if contract is paused
      const isPaused = await contract.paused();

      return NextResponse.json({
        accountIdUsed: isAccountIdUsed,
        claimingFee: claimingFee.toString(),
        contractBalance: contractBalance.toString(),
        contractPaused: isPaused,
        canClaim: !isAccountIdUsed && !isPaused && contractBalance > 0
      });

    } catch (contractError) {
      console.error('Contract interaction error:', contractError);
      return NextResponse.json(
        { error: 'Unable to check claim status' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Error checking claim status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}