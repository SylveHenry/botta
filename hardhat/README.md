# AirdropVault Smart Contract Project

This project contains the AirdropVault smart contract - an airdrop claiming system with signature-based authorization.

## Features

- Account ID validation (must start with 'd', 'x', or 't' followed by digits)
- Signature-based claim authorization
- Nonce-based replay protection
- Multiple claims per address with unique account IDs
- Owner controls: signer updates, token deposits/withdrawals, pause/unpause
- Built with OpenZeppelin contracts for security

## Usage

```shell
npx hardhat help
npx hardhat compile
npx hardhat node
npx hardhat ignition deploy ./ignition/modules/AirdropVault.ts
```
