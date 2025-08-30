// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC1363.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title BottaCoin
 * @dev ERC20 Token with burnable functionality, permit, callback support, default lock mechanism, mintable functionality and transferable ownership
 * Token Name: Botta
 * Token Symbol: BOTTA
 * Initial Supply: 10,000,000,000 (10 Billion tokens minted to owner on deployment)
 * Features: ERC1363 callbacks, default lock mechanism, permit functionality, owner-controlled minting
 * 
 * @notice IMPORTANT: ERC1363 + Lock Interaction
 * When the lock mechanism is enabled, ERC1363 transfer functions (transferAndCall, transferFromAndCall)
 * will FAIL if the sender is not exempt from lock restrictions. However, approveAndCall is unaffected
 * by the lock since it only performs approval without transferring tokens. This may cause unexpected
 * failures in dApps that rely on ERC1363 transfer callbacks. Ensure that contracts using ERC1363
 * transfer functionality are either:
 * 1. Added to the exemption list via addExemption(), or
 * 2. The lock is disabled via disableLock() before using ERC1363 transfer features
 * 
 * @notice SECURITY: Ownership Renouncement Protection
 * The contract prevents renouncing ownership while lock or mint controls are enabled to prevent
 * permanently bricking the token. Owner must first disable both lock and mint before renouncing.
 * 
 * @notice USER FUNDS: Lock Behavior
 * When lock is enabled, exempt addresses can send tokens to non-exempt users, but those recipients
 * cannot send tokens out until they are exempted or the lock is disabled. Plan accordingly.
 */
contract BottaCoin is ERC20, ERC20Burnable, ERC20Permit, ERC1363, Ownable {
    using SafeERC20 for IERC20;
    
    // Lock mechanism state variables
    bool private _lockEnabled = true;
    mapping(address => bool) public isExemptFromLock;
    
    // Mint mechanism state variables
    bool private _mintEnabled = true;
    
    // Events
    event LockDisabled();
    event ExemptionAdded(address indexed account);
    event ExemptionRemoved(address indexed account);
    event MintDisabled();
    event TokensMinted(address indexed to, uint256 amount);
    /**
     * @dev Constructor that mints 10 billion tokens to the initial owner.
     * @param initialOwner The address that will own the contract
     */
    constructor(address initialOwner) 
        ERC20("Botta", "BOTTA") 
        ERC20Permit("Botta")
        ERC1363()
        Ownable(initialOwner)
    {
        require(initialOwner != address(0), "Owner cannot be zero address");
        
        // Owner is exempt from lock by default
        isExemptFromLock[initialOwner] = true;
        
        // Mint 10 billion tokens (10,000,000,000 * 10^18)
        // Gas optimization: use unchecked math for known constant calculation
        uint256 initialSupply = 10_000_000_000 * 10**decimals();
        unchecked {
            _mint(initialOwner, initialSupply);
        }
        emit TokensMinted(initialOwner, initialSupply);
    }


    
    /**
     * @dev Mint tokens to a specified address (only owner can call)
     * @param to The address to mint tokens to
     * @param amount The amount of tokens to mint
     */
    function mint(address to, uint256 amount) public onlyOwner {
        require(_mintEnabled, "Minting is permanently disabled");
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be greater than zero");
        
        _mint(to, amount);
        emit TokensMinted(to, amount);
    }
    
    /**
     * @dev Permanently disable the mint mechanism (only owner can call)
     * Once disabled, cannot be re-enabled
     */
    function disableMint() public onlyOwner {
        require(_mintEnabled, "Mint is already disabled");
        _mintEnabled = false;
        emit MintDisabled();
    }
    
    /**
     * @dev Check if mint is currently enabled
     * @return bool indicating if mint is enabled
     */
    function isMintEnabled() public view returns (bool) {
        return _mintEnabled;
    }
    
    /**
     * @dev Permanently disable the lock mechanism (only owner can call)
     * Once disabled, cannot be re-enabled
     */
    function disableLock() public onlyOwner {
        require(_lockEnabled, "Lock is already disabled");
        _lockEnabled = false;
        emit LockDisabled();
    }
    
    /**
     * @dev Add an address to the exemption list (only owner can call)
     * @param account The address to exempt from lock
     */
    function addExemption(address account) public onlyOwner {
        require(account != address(0), "Cannot exempt zero address");
        // Gas optimization: cache the mapping value to avoid double SLOAD
        bool currentStatus = isExemptFromLock[account];
        require(!currentStatus, "Address already exempt");
        isExemptFromLock[account] = true;
        emit ExemptionAdded(account);
    }
    
    /**
     * @dev Remove an address from the exemption list (only owner can call)
     * @param account The address to remove from exemption
     */
    function removeExemption(address account) public onlyOwner {
        // Gas optimization: cache the mapping value to avoid double SLOAD
        bool currentStatus = isExemptFromLock[account];
        require(currentStatus, "Address not exempt");
        isExemptFromLock[account] = false;
        emit ExemptionRemoved(account);
    }
    
    /**
     * @dev Check if lock is currently enabled
     * @return bool indicating if lock is enabled
     */
    function isLockEnabled() public view returns (bool) {
        return _lockEnabled;
    }
    
    /**
     * @dev Check if an address is exempt from lock restrictions
     * @param account The address to check
     * @return bool indicating if the address is exempt from lock
     * @notice This function provides a more user-friendly way for dApps to check exemption status
     */
    function isExempt(address account) external view returns (bool) {
        return isExemptFromLock[account];
    }
    
    /**
     * @dev Emergency function to withdraw stuck ETH (only owner can call)
     * @param to The address to send the ETH to
     * @param amount The amount of ETH to withdraw in wei
     */
    function withdrawStuckEth(address payable to, uint256 amount) external onlyOwner {
        require(to != address(0), "Cannot withdraw to zero address");
        require(amount <= address(this).balance, "Insufficient ETH balance");
        
        (bool success, ) = to.call{value: amount}("");
        require(success, "ETH transfer failed");
    }
    
    /**
     * @dev Emergency function to withdraw stuck ERC20 tokens (only owner can call)
     * @param token The address of the ERC20 token contract
     * @param to The address to send the tokens to
     * @param amount The amount of tokens to withdraw
     */
    function withdrawStuckERC20(address token, address to, uint256 amount) external onlyOwner {
        require(token != address(0), "Cannot withdraw zero token address");
        require(to != address(0), "Cannot withdraw to zero address");
        require(token != address(this), "Cannot withdraw own tokens");
        
        IERC20(token).safeTransfer(to, amount);
    }

    /**
     * @dev Override renounceOwnership to prevent renouncing while lock or mint is enabled
     * This prevents the contract from being permanently locked or having infinite mint capability
     */
    function renounceOwnership() public virtual override {
        require(!_lockEnabled && !_mintEnabled, "Cannot renounce while lock or mint is enabled");
        super.renounceOwnership();
    }

    /**
     * @dev Override _update to implement lock mechanism
     */
    function _update(
        address from,
        address to,
        uint256 value
    ) internal virtual override(ERC20) {
        // Skip lock check for minting (from == address(0)) and burning (to == address(0))
        if (from != address(0) && to != address(0)) {
            // If lock is enabled, check if sender is exempt
            if (_lockEnabled) {
                 require(
                     isExemptFromLock[from],
                     "Token transfers are locked. Only exempt addresses can transfer."
                 );
             }
        }
        
        super._update(from, to, value);
    }
    

}
