// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

contract AirdropVault is Ownable, Pausable, ReentrancyGuard {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    IERC20 public airdropToken;
    address public signerAddress;
    uint256 public claimingFee;
    uint256 public refClaimingFee;
    
    // Signature expiration settings
    uint256 public individualExpirationDuration = 10 minutes;
    uint256 public globalMaxExpirationDuration = 15 minutes;
    
    // Standard burn address - tokens sent here are effectively burned
    address public constant BURN_ADDRESS = 0x000000000000000000000000000000000000dEaD;
    
    // Fixed salt for refClaim nonce hashing to prevent replay attacks
    bytes32 private constant REF_CLAIM_SALT = keccak256("refClaim");
    
    // String constant for refClaim signature type identifier
    string private constant REF_CLAIM_TYPE = "refClaim";
    
    // Burn mechanism state
    uint256 public burnInitiatedAt;
    bool public burnInitiated;
    uint256 public constant BURN_DELAY = 48 hours;
    
    // Mapping to track used nonces
    mapping(bytes32 => bool) public usedNonces;
    
    // Mapping to track globally used account IDs (cannot be reused by anyone)
    mapping(bytes32 => bool) public usedAccountIds;
    
    // Referral system mappings
    mapping(bytes32 => uint256) public referralCounts; // Track referral count for each accountId
    mapping(bytes32 => bool) public hasInitialClaim; // Track if accountId has made initial claim
    mapping(bytes32 => bool) public usedRefNonces; // Track used nonces for refClaim
    
    // Claim tracking mappings
    mapping(bytes32 => uint256) public claimAmounts; // Track amount claimed for each accountId
    mapping(bytes32 => uint256) public claimTimestamps; // Track timestamp of claim for each accountId
    mapping(bytes32 => address) public claimAddresses; // Track address that made the claim for each accountId
    
    event TokensClaimed(
        address indexed claimer,
        bytes32 accountId,
        uint256 amount,
        bytes32 nonce,
        bytes32 refAccountId,
        uint256 timestamp
    );
    
    event RefTokensClaimed(
        address indexed claimer,
        bytes32 accountId,
        uint256 amount,
        bytes32 nonce,
        uint256 referralCountUsed,
        uint256 timestamp
    );
    
    event ClaimFailed(
        address indexed user,
        bytes32 indexed accountId,
        bytes32 indexed nonce,
        string reason,
        uint256 timestamp,
        uint256 feePaid,
        bool refunded
    );
    
    event RefClaimFailed(
        address indexed user,
        bytes32 indexed accountId,
        bytes32 indexed nonce,
        string reason,
        uint256 timestamp,
        uint256 feePaid
    );
    
    event SignerUpdated(address indexed oldSigner, address indexed newSigner);
    event TokensDeposited(uint256 amount);
    event TokensWithdrawn(uint256 amount);
    event ClaimingFeeUpdated(uint256 oldFee, uint256 newFee);
    event RefClaimingFeeUpdated(uint256 oldFee, uint256 newFee);
    event SignatureExpired(bytes32 accountId, uint256 timestamp, uint256 expiration);
    event ExpirationDurationUpdated(string durationType, uint256 oldDuration, uint256 newDuration);
    event BurnInitiated(uint256 executeAfter);
    event BurnExecuted(uint256 amount);
    event BurnCancelled();
    event RefundFallbackToOwner(address indexed user, uint256 amount, string reason);
    
    constructor(
        address _airdropToken,
        address _signerAddress,
        address _owner
    ) Ownable(_owner) {
        require(_airdropToken != address(0), "Invalid token address");
        require(_signerAddress != address(0), "Invalid signer address");
        
        airdropToken = IERC20(_airdropToken);
        signerAddress = _signerAddress;
        claimingFee = 0.00015 ether; // Default claiming fee
        refClaimingFee = 0 ether; // Default ref claiming fee
        burnInitiated = false;
        burnInitiatedAt = 0;
    }
    
    // Note: Account ID format validation (must start with'twitter' followed by digits) 
    // is handled off-chain before hashing to bytes32. The contract only validates that the 
    // accountId is non-zero and hasn't been used before.
    
    /**
     * @dev Claims airdrop tokens with refundable fee validation
     * @param accountId Account ID as bytes32 (format validation handled off-chain)
     * @param amount Amount of tokens to claim
     * @param nonce Unique nonce for this claim
     * @param creationTimestamp Timestamp when signature was created
     * @param expirationTimestamp Individual expiration timestamp for this signature
     * @param refAccountId Referrer account ID
     * @param signature Signature from the authorized signer
     */
    function claim(
        bytes32 accountId,
        uint256 amount,
        bytes32 nonce,
        uint256 creationTimestamp,
        uint256 expirationTimestamp,
        bytes32 refAccountId,
        bytes memory signature
    ) external payable whenNotPaused nonReentrant {
        // Cache block.timestamp for gas optimization
        uint256 currentTimestamp = block.timestamp;
        
        // Enhanced nonce hashing: combines user address, account ID, and nonce for maximum security
        bytes32 nonceHash = keccak256(abi.encodePacked(msg.sender, accountId, nonce));
        
        // Check exact claiming fee first
        if (msg.value != claimingFee) {
            emit ClaimFailed(msg.sender, accountId, nonce, "Exact claiming fee required", currentTimestamp, msg.value, false);
            revert("Exact claiming fee required");
        }
        
        // Store fee for potential refund
        uint256 feeToRefund = msg.value;
        bool shouldRefund = false;
        string memory failureReason = "";
        
        // Basic validations with refund logic
        if (accountId == bytes32(0)) {
            shouldRefund = true;
            failureReason = "Invalid account ID";
        } else if (amount == 0) {
            shouldRefund = true;
            failureReason = "Amount must be greater than 0";
        } else {
             // Check if already used - NO REFUND for nonce/accountId reuse (spam prevention)
             if (usedNonces[nonceHash]) {
                emit ClaimFailed(msg.sender, accountId, nonce, "Nonce already used", currentTimestamp, msg.value, false);
                revert("Nonce already used");
            }
            
            if (usedAccountIds[accountId]) {
                emit ClaimFailed(msg.sender, accountId, nonce, "Account ID already used globally", currentTimestamp, msg.value, false);
                revert("Account ID already used globally");
            }
            
            // Validate signature expiration - REFUNDABLE
            if (currentTimestamp > expirationTimestamp) {
                shouldRefund = true;
                failureReason = "Signature expired (individual)";
            } else if (expirationTimestamp > creationTimestamp + individualExpirationDuration) {
                shouldRefund = true;
                failureReason = "Individual expiration exceeds limit";
            } else if (expirationTimestamp > creationTimestamp + globalMaxExpirationDuration) {
                shouldRefund = true;
                failureReason = "Signature exceeds global maximum duration";
            } else if (creationTimestamp > currentTimestamp) {
                shouldRefund = true;
                failureReason = "Signature creation time is in the future";
            } else if (refAccountId != bytes32(0) && refAccountId == accountId) {
                shouldRefund = true;
                failureReason = "Self-referral not allowed";
            } else {
                // Verify signature - REFUNDABLE
                bytes32 messageHash = keccak256(
                    abi.encode(msg.sender, accountId, amount, nonce, creationTimestamp, expirationTimestamp, refAccountId)
                );
                bytes32 ethSignedMessageHash = messageHash.toEthSignedMessageHash();
                address recoveredSigner = ethSignedMessageHash.recover(signature);
                
                if (recoveredSigner != signerAddress) {
                    shouldRefund = true;
                    failureReason = "Invalid signature";
                }
            }
        }
        
        // Handle refund if validation failed
        if (shouldRefund) {
            bool refundSuccess = _executeRefund(msg.sender, feeToRefund);
            emit ClaimFailed(msg.sender, accountId, nonce, failureReason, currentTimestamp, feeToRefund, refundSuccess);
            revert(failureReason);
        }
        
        // All validations passed - mark as used and transfer tokens
        usedNonces[nonceHash] = true;
        usedAccountIds[accountId] = true;
        hasInitialClaim[accountId] = true;
        
        // Store claim information
        claimAmounts[accountId] = amount;
        claimTimestamps[accountId] = currentTimestamp;
        claimAddresses[accountId] = msg.sender;
        
        // Increment referral count for referrer if valid (referrer doesn't need initial claim)
        if (refAccountId != bytes32(0)) {
            referralCounts[refAccountId]++;
        }
        
        // Transfer tokens
        if (!airdropToken.transfer(msg.sender, amount)) {
            emit ClaimFailed(msg.sender, accountId, nonce, "Token transfer failed", currentTimestamp, 0, false);
            revert("Token transfer failed");
        }
        
        emit TokensClaimed(msg.sender, accountId, amount, nonce, refAccountId, currentTimestamp);
    }
    
    /**
     * @dev Claims referral bonus tokens with adjustable fee
     * @param accountId Account ID as bytes32 (format validation handled off-chain)
     * @param amount Amount of tokens to claim
     * @param nonce Unique nonce for this claim
     * @param creationTimestamp Timestamp when signature was created
     * @param expirationTimestamp Individual expiration timestamp for this signature
     * @param signature Signature from the authorized signer
     */
    function refClaim(
        bytes32 accountId,
        uint256 amount,
        bytes32 nonce,
        uint256 creationTimestamp,
        uint256 expirationTimestamp,
        bytes memory signature
    ) external payable whenNotPaused nonReentrant {
        // Cache block.timestamp for gas optimization
        uint256 currentTimestamp = block.timestamp;
        
        // Enhanced nonce hashing for refClaim: combines user address, account ID, and nonce with fixed salt
        bytes32 refNonceHash = keccak256(abi.encodePacked(msg.sender, accountId, nonce, REF_CLAIM_SALT));
        
        // Check exact ref claiming fee first
        if (msg.value != refClaimingFee) {
            emit RefClaimFailed(msg.sender, accountId, nonce, "Exact ref claiming fee required", currentTimestamp, msg.value);
            revert("Exact ref claiming fee required");
        }
        
        // Store fee for potential refund
        uint256 feeToRefund = msg.value;
        bool shouldRefund = false;
        string memory failureReason = "";
        
        // Basic validations with refund logic
        if (accountId == bytes32(0)) {
            shouldRefund = true;
            failureReason = "Invalid account ID";
        } else if (amount == 0) {
            shouldRefund = true;
            failureReason = "Amount must be greater than 0";
        } else {
            // Check if already used - NO REFUND for nonce reuse (spam prevention)
            if (usedRefNonces[refNonceHash]) {
                emit RefClaimFailed(msg.sender, accountId, nonce, "Ref nonce already used", currentTimestamp, msg.value);
                revert("Ref nonce already used");
            }
            
            if (!hasInitialClaim[accountId]) {
                shouldRefund = true;
                failureReason = "Must make initial claim first";
            } else if (referralCounts[accountId] == 0) {
                shouldRefund = true;
                failureReason = "No referrals available";
            } else if (currentTimestamp > expirationTimestamp) {
                shouldRefund = true;
                failureReason = "Signature expired (individual)";
            } else if (expirationTimestamp > creationTimestamp + individualExpirationDuration) {
                shouldRefund = true;
                failureReason = "Individual expiration exceeds limit";
            } else if (expirationTimestamp > creationTimestamp + globalMaxExpirationDuration) {
                shouldRefund = true;
                failureReason = "Signature exceeds global maximum duration";
            } else if (creationTimestamp > currentTimestamp) {
                shouldRefund = true;
                failureReason = "Signature creation time is in the future";
            } else {
                // Verify signature - REFUNDABLE
                bytes32 messageHash = keccak256(
                    abi.encode(msg.sender, accountId, amount, nonce, creationTimestamp, expirationTimestamp, REF_CLAIM_TYPE)
                );
                bytes32 ethSignedMessageHash = messageHash.toEthSignedMessageHash();
                address recoveredSigner = ethSignedMessageHash.recover(signature);
                
                if (recoveredSigner != signerAddress) {
                    shouldRefund = true;
                    failureReason = "Invalid signature";
                }
            }
        }
        
        // Handle refund if validation failed
        if (shouldRefund) {
            _executeRefund(msg.sender, feeToRefund);
            emit RefClaimFailed(msg.sender, accountId, nonce, failureReason, currentTimestamp, feeToRefund);
            revert(failureReason);
        }
        
        // Store current referral count before reset
        uint256 currentReferralCount = referralCounts[accountId];
        
        // Mark nonce as used and reset referral count
        usedRefNonces[refNonceHash] = true;
        referralCounts[accountId] = 0;
        
        // Transfer tokens
        if (!airdropToken.transfer(msg.sender, amount)) {
            emit RefClaimFailed(msg.sender, accountId, nonce, "Token transfer failed", currentTimestamp, 0);
            revert("Token transfer failed");
        }
        
        emit RefTokensClaimed(msg.sender, accountId, amount, nonce, currentReferralCount, currentTimestamp);
    }
    
    /**
     * @dev Internal function to handle refund logic with fallback to owner
     * @param user Address to refund
     * @param amount Amount to refund
     * @return refundSuccess Whether the refund to user succeeded
     */
    function _executeRefund(
        address user,
        uint256 amount
    ) internal returns (bool refundSuccess) {
        // Attempt refund to user first
        (refundSuccess, ) = payable(user).call{value: amount}("");
        
        if (!refundSuccess) {
            // Fallback: Send to owner and log the event
            emit RefundFallbackToOwner(user, amount, "User refund failed");
            
            // Owner can later manually refund legitimate users
            (bool ownerRefundSuccess, ) = payable(owner()).call{value: amount}("");
            require(ownerRefundSuccess, "Owner fallback refund failed");
        }
    }
    
    /**
     * @dev Updates the signer address (only owner)
     */
    function updateSigner(address _newSigner) external onlyOwner {
        require(_newSigner != address(0), "Invalid signer address");
        address oldSigner = signerAddress;
        signerAddress = _newSigner;
        emit SignerUpdated(oldSigner, _newSigner);
    }
    
    /**
     * @dev Deposits airdrop tokens to the contract (only owner)
     */
    function depositTokens(uint256 amount) external onlyOwner {
        require(amount > 0, "Amount must be greater than 0");
        require(
            airdropToken.transferFrom(msg.sender, address(this), amount),
            "Token transfer failed"
        );
        emit TokensDeposited(amount);
    }
    
    /**
     * @dev Updates the claiming fee (only owner)
     */
    function updateClaimingFee(uint256 _newFee) external onlyOwner {
        uint256 oldFee = claimingFee;
        claimingFee = _newFee;
        emit ClaimingFeeUpdated(oldFee, _newFee);
    }
    
    /**
     * @dev Updates the ref claiming fee (only owner)
     */
    function updateRefClaimingFee(uint256 _newFee) external onlyOwner {
        uint256 oldFee = refClaimingFee;
        refClaimingFee = _newFee;
        emit RefClaimingFeeUpdated(oldFee, _newFee);
    }
    
    /**
     * @dev Updates the individual signature expiration duration (only owner)
     */
    function updateIndividualExpirationDuration(uint256 _newDuration) external onlyOwner {
        require(_newDuration > 0, "Duration must be greater than 0");
        require(_newDuration <= globalMaxExpirationDuration, "Individual duration cannot exceed global maximum");
        
        uint256 oldDuration = individualExpirationDuration;
        individualExpirationDuration = _newDuration;
        emit ExpirationDurationUpdated("individual", oldDuration, _newDuration);
    }
    
    /**
     * @dev Updates the global maximum signature expiration duration (only owner)
     */
    function updateGlobalMaxExpirationDuration(uint256 _newDuration) external onlyOwner {
        require(_newDuration > 0, "Duration must be greater than 0");
        require(_newDuration >= individualExpirationDuration, "Global maximum cannot be less than individual duration");
        
        uint256 oldDuration = globalMaxExpirationDuration;
        globalMaxExpirationDuration = _newDuration;
        emit ExpirationDurationUpdated("global", oldDuration, _newDuration);
    }
    
    /**
     * @dev Withdraws all airdrop tokens from the contract (only owner)
     */
    function withdrawAllTokens() external onlyOwner {
        // Cache external call for gas optimization
        uint256 balance = airdropToken.balanceOf(address(this));
        require(balance > 0, "No tokens to withdraw");
        
        require(
            airdropToken.transfer(msg.sender, balance),
            "Token transfer failed"
        );
        
        emit TokensWithdrawn(balance);
    }
    
    /**
     * @dev Withdraws collected claiming fees (only owner)
     */
    function withdrawFees() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");
        
        (bool success, ) = payable(msg.sender).call{value: balance}("");
        require(success, "Fee withdrawal failed");
    }
    
    /**
     * @dev Emergency function to withdraw stuck ETH (only owner)
     */
    function withdrawStuckETH(uint256 amount) external onlyOwner nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(address(this).balance >= amount, "Insufficient ETH balance");
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "ETH withdrawal failed");
    }
    
    /**
     * @dev Emergency function to withdraw stuck ERC20 tokens (only owner)
     */
    function withdrawStuckERC20(address tokenAddress, uint256 amount) external onlyOwner nonReentrant {
        require(tokenAddress != address(0), "Invalid token address");
        require(amount > 0, "Amount must be greater than 0");
        
        IERC20 token = IERC20(tokenAddress);
        // Cache external call for gas optimization
        uint256 tokenBalance = token.balanceOf(address(this));
        require(tokenBalance >= amount, "Insufficient token balance");
        
        require(token.transfer(msg.sender, amount), "Token transfer failed");
    }
    
    /**
     * @dev Initiates burn process with 48-hour delay (only owner)
     */
    function initiateBurn() external onlyOwner {
        require(!burnInitiated, "Burn already initiated");
        require(airdropToken.balanceOf(address(this)) > 0, "No tokens to burn");
        
        // Cache block.timestamp for gas optimization
        uint256 currentTimestamp = block.timestamp;
        burnInitiated = true;
        burnInitiatedAt = currentTimestamp;
        
        emit BurnInitiated(currentTimestamp + BURN_DELAY);
    }
    
    /**
     * @dev Executes burn after 48-hour delay (only owner)
     */
    function executeBurn() external onlyOwner nonReentrant {
        require(burnInitiated, "Burn not initiated");
        require(block.timestamp >= burnInitiatedAt + BURN_DELAY, "Burn delay not met");
        
        // Cache external call for gas optimization
        uint256 tokenBalance = airdropToken.balanceOf(address(this));
        require(tokenBalance > 0, "No tokens to burn");
        
        // Transfer tokens to burn address (0xdEaD)
        require(
            airdropToken.transfer(BURN_ADDRESS, tokenBalance),
            "Burn transfer failed"
        );
        
        // Clear burn state
        burnInitiated = false;
        burnInitiatedAt = 0;
        
        emit BurnExecuted(tokenBalance);
    }
    
    /**
     * @dev Cancels pending burn (only owner)
     */
    function cancelBurn() external onlyOwner {
        require(burnInitiated, "No burn to cancel");
        
        // Clear burn state
        burnInitiated = false;
        burnInitiatedAt = 0;
        
        emit BurnCancelled();
    }
    
    /**
     * @dev Pauses the contract (only owner)
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @dev Unpauses the contract (only owner)
     */
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Returns the current token balance of the contract
     */
    function getContractBalance() external view returns (uint256) {
        return airdropToken.balanceOf(address(this));
    }
    
    /**
     * @dev Checks if a nonce has been used for a specific user and account ID
     */
    function isNonceUsed(address user, bytes32 accountId, bytes32 nonce) external view returns (bool) {
        bytes32 hashedNonce = keccak256(abi.encodePacked(user, accountId, nonce));
        return usedNonces[hashedNonce];
    }
    
    /**
     * @dev Checks if an account ID has been used globally
     */
    function isAccountIdUsed(bytes32 accountId) external view returns (bool) {
        return usedAccountIds[accountId];
    }
    

    
    /**
     * @dev Returns the current claiming fee
     */
    function getClaimingFee() external view returns (uint256) {
        return claimingFee;
    }
    
    /**
     * @dev Returns the current ref claiming fee
     */
    function getRefClaimingFee() external view returns (uint256) {
        return refClaimingFee;
    }
    
    /**
     * @dev Returns the contract's ETH balance (collected fees)
     */
    function getETHBalance() external view returns (uint256) {
        return address(this).balance;
    }
    
    /**
     * @dev Returns burn status and timing information
     */
    function getBurnStatus() external view returns (
        bool burnInitiatedStatus,
        uint256 burnInitiatedTimestamp,
        uint256 burnExecutableAfter
    ) {
        if (!burnInitiated) {
            return (false, 0, 0);
        }
        return (burnInitiated, burnInitiatedAt, burnInitiatedAt + BURN_DELAY);
    }
    
    /**
     * @dev Checks if burn can be executed
     */
    function canExecuteBurn() external view returns (bool) {
        return burnInitiated && block.timestamp >= burnInitiatedAt + BURN_DELAY;
    }
    
    /**
     * @dev Returns the time remaining until burn can be executed
     * @return timeRemaining Time in seconds until burn is executable (0 if not initiated or already executable)
     */
    function getTimeUntilBurnExecutable() external view returns (uint256 timeRemaining) {
        if (!burnInitiated) return 0;
        
        uint256 executeAfter = burnInitiatedAt + BURN_DELAY;
        if (block.timestamp >= executeAfter) return 0;
        
        return executeAfter - block.timestamp;
    }
    
    /**
     * @dev Returns the current signature expiration settings
     */
    function getExpirationSettings() external view returns (
        uint256 individualDuration,
        uint256 globalMaxDuration
    ) {
        return (individualExpirationDuration, globalMaxExpirationDuration);
    }
    
    /**
     * @dev Checks if a signature with given timestamps would be valid
     */
    function isSignatureTimestampValid(
        uint256 creationTimestamp,
        uint256 expirationTimestamp
    ) external view returns (
        bool isValid,
        string memory validationMessage
    ) {
        if (creationTimestamp > block.timestamp) {
            return (false, "Creation time is in the future");
        }
        
        if (block.timestamp > expirationTimestamp) {
            return (false, "Signature has expired");
        }
        
        if (expirationTimestamp > creationTimestamp + individualExpirationDuration) {
            return (false, "Individual expiration exceeds limit");
        }
        
        if (expirationTimestamp > creationTimestamp + globalMaxExpirationDuration) {
            return (false, "Signature exceeds global maximum duration");
        }
        
        return (true, "Valid");
    }
    
    /**
     * @dev Returns the maximum valid expiration timestamp for a signature created now
     */
    function getMaxValidExpirationTimestamp() external view returns (
        uint256 maxIndividualExpiration,
        uint256 maxGlobalExpiration
    ) {
        uint256 currentTime = block.timestamp;
        return (currentTime + individualExpirationDuration, currentTime + globalMaxExpirationDuration);
    }
    
    /**
     * @dev Returns the referral count for an account ID
     */
    function getReferralCount(bytes32 accountId) external view returns (uint256) {
        return referralCounts[accountId];
    }
    
    /**
     * @dev Checks if an account ID has made initial claim
     */
    function hasAccountMadeInitialClaim(bytes32 accountId) external view returns (bool) {
        return hasInitialClaim[accountId];
    }
    
    /**
     * @dev Checks if a ref nonce has been used for a specific user and account ID
     */
    function isRefNonceUsed(address user, bytes32 accountId, bytes32 nonce) external view returns (bool) {
        bytes32 refNonceHash = keccak256(abi.encodePacked(user, accountId, nonce, REF_CLAIM_SALT));
        return usedRefNonces[refNonceHash];
    }
    
    /**
     * @dev Returns the amount claimed for a specific account ID
     */
    function getClaimAmount(bytes32 accountId) external view returns (uint256) {
        return claimAmounts[accountId];
    }
    
    /**
     * @dev Returns the timestamp when the claim was made for a specific account ID
     */
    function getClaimTimestamp(bytes32 accountId) external view returns (uint256) {
        return claimTimestamps[accountId];
    }
    
    /**
     * @dev Returns the address that made the claim for a specific account ID
     */
    function getClaimAddress(bytes32 accountId) external view returns (address) {
        return claimAddresses[accountId];
    }
    
    /**
     * @dev Returns complete claim information for a specific account ID
     * @param accountId The account ID to query
     * @return hasClaimed Whether the account has made a claim
     * @return amount The amount claimed (0 if not claimed)
     * @return timestamp The timestamp of the claim (0 if not claimed)
     * @return claimer The address that made the claim (zero address if not claimed)
     */
    function getClaimInfo(bytes32 accountId) external view returns (
        bool hasClaimed,
        uint256 amount,
        uint256 timestamp,
        address claimer
    ) {
        hasClaimed = usedAccountIds[accountId];
        amount = claimAmounts[accountId];
        timestamp = claimTimestamps[accountId];
        claimer = claimAddresses[accountId];
    }
}
