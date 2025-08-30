// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://hardhat.org/ignition

import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const AirdropVaultModule = buildModule("AirdropVaultModule", (m) => {
  // Default parameters - these should be updated for actual deployment
  const airdropToken = m.getParameter("airdropToken", "0x0000000000000000000000000000000000000000");
  const signerAddress = m.getParameter("signerAddress", "0x0000000000000000000000000000000000000000");
  const owner = m.getParameter("owner", "0x0000000000000000000000000000000000000000");

  const airdropVault = m.contract("AirdropVault", [airdropToken, signerAddress, owner]);

  return { airdropVault };
});

export default AirdropVaultModule;
