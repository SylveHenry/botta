// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://hardhat.org/ignition

import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const BottaCoinModule = buildModule("BottaCoinModule", (m) => {
  // Initial owner parameter - this should be set during deployment
  const initialOwner = m.getParameter("initialOwner", "0x418F41465635733f3797a58dB0eEFbCBE915429a");

  const bottaCoin = m.contract("BottaCoin", [initialOwner]);

  return { bottaCoin };
});

export default BottaCoinModule;