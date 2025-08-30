/**
 * Deployment configuration utility
 * Provides contract addresses and RPC URLs based on the NEXT_PUBLIC_DEPLOYMENT environment variable
 */

export interface DeploymentConfig {
  airdropVaultAddress: string;
  erc20TokenAddress: string;
  rpcUrl: string;
  chainName: string;
}

/**
 * Get deployment configuration based on NEXT_PUBLIC_DEPLOYMENT environment variable
 * @returns DeploymentConfig object with addresses and URLs for current deployment
 */
export function getDeploymentConfig(): DeploymentConfig {
  const deployment = process.env.NEXT_PUBLIC_DEPLOYMENT;
  
  if (deployment === 'mainnet') {
    return {
      airdropVaultAddress: process.env.NEXT_PUBLIC_AIRDROP_VAULT_MAINNET!,
      erc20TokenAddress: process.env.NEXT_PUBLIC_ERC20_TOKEN_MAINNET!,
      rpcUrl: process.env.BASE_MAINNET_RPC_URL!,
      chainName: 'Base Mainnet'
    };
  } else {
    return {
      airdropVaultAddress: process.env.NEXT_PUBLIC_AIRDROP_VAULT_SEPOLIA!,
      erc20TokenAddress: process.env.NEXT_PUBLIC_ERC20_TOKEN_SEPOLIA!,
      rpcUrl: process.env.BASE_SEPOLIA_RPC_URL!,
      chainName: 'Base Sepolia'
    };
  }
}

/**
 * Get the current deployment environment
 * @returns 'mainnet' or 'testnet'
 */
export function getDeploymentEnvironment(): 'mainnet' | 'testnet' {
  const deployment = process.env.NEXT_PUBLIC_DEPLOYMENT;
  return deployment === 'mainnet' ? 'mainnet' : 'testnet';
}

/**
 * Check if current deployment is mainnet
 * @returns boolean indicating if current deployment is mainnet
 */
export function isMainnet(): boolean {
  return getDeploymentEnvironment() === 'mainnet';
}

/**
 * Check if current deployment is testnet
 * @returns boolean indicating if current deployment is testnet
 */
export function isTestnet(): boolean {
  return getDeploymentEnvironment() === 'testnet';
}