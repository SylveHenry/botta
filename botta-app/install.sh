#!/bin/bash

# BOTTA Web Application - Docker Installation Script
# This script automates the deployment of the BOTTA web application using Docker

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if port is available
check_port() {
    if netstat -tuln | grep -q ":$1 "; then
        return 1
    else
        return 0
    fi
}

# Function to validate environment variables
validate_env_vars() {
    local missing_vars=()
    local required_vars=(
        "MONGODB_URI"
        "DATABASE_NAME"
        "SIGNER_PRIVATE_KEY"
        "NEXT_PUBLIC_TWITTER_CLIENT_ID"
        "TWITTER_CLIENT_SECRET"
        "NEXT_PUBLIC_REDIRECT_URI"
        "BASE_SEPOLIA_RPC_URL"
        "BASE_MAINNET_RPC_URL"
        "NEXT_PUBLIC_AIRDROP_VAULT_SEPOLIA"
        "NEXT_PUBLIC_ERC20_TOKEN_SEPOLIA"
        "NEXT_PUBLIC_AIRDROP_VAULT_MAINNET"
        "NEXT_PUBLIC_ERC20_TOKEN_MAINNET"
        "NEXT_PUBLIC_DEPLOYMENT"
        "NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID"
        "NEXT_PUBLIC_APP_URL"
        "NEXT_PUBLIC_TURNSTILE_SITE_KEY"
        "TURNSTILE_SECRET_KEY"
    )
    
    # Source the .env file to load variables
    if [ -f ".env" ]; then
        set -a  # automatically export all variables
        source .env
        set +a  # stop automatically exporting
    fi
    
    # Check each required variable
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ] || [ "${!var}" = "your_${var,,}" ] || [[ "${!var}" == *"your_"* ]]; then
            missing_vars+=("$var")
        fi
    done
    
    # Report missing variables
    if [ ${#missing_vars[@]} -ne 0 ]; then
        print_error "The following required environment variables are missing or have placeholder values:"
        for var in "${missing_vars[@]}"; do
            print_error "  - $var"
        done
        print_error "Please update your .env file with actual values before proceeding."
        return 1
    fi
    
    return 0
}

print_status "Starting BOTTA Web Application installation..."

# Check if Docker is installed
if ! command_exists docker; then
    print_error "Docker is not installed. Please install Docker first."
    print_status "Visit: https://docs.docker.com/engine/install/ubuntu/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
    print_error "Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if Docker service is running
if ! systemctl is-active --quiet docker; then
    print_status "Starting Docker service..."
    sudo systemctl start docker
    sudo systemctl enable docker
fi

# Check if port 3000 is available
if ! check_port 3000; then
    print_error "Port 3000 is already in use. Please stop the service using port 3000 or change the port in docker-compose.yml"
    print_status "You can check what's using port 3000 with: sudo netstat -tulpn | grep :3000"
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    print_warning ".env file not found. Creating a template .env file..."
    cat > .env << EOF
# BOTTA Application Environment Variables
# Copy this file and update with your actual values

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/botta
DATABASE_NAME=botta

# Application URLs
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_REDIRECT_URI=http://localhost:3000/api/auth/twitter/callback

# Twitter OAuth Configuration
NEXT_PUBLIC_TWITTER_CLIENT_ID=your_twitter_client_id
TWITTER_CLIENT_SECRET=your_twitter_client_secret

# Turnstile Configuration (Cloudflare)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_turnstile_site_key
TURNSTILE_SECRET_KEY=your_turnstile_secret_key

# Blockchain Configuration
NEXT_PUBLIC_DEPLOYMENT=mainnet
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id

# Mainnet Configuration
NEXT_PUBLIC_AIRDROP_VAULT_MAINNET=your_airdrop_vault_address
NEXT_PUBLIC_ERC20_TOKEN_MAINNET=your_erc20_token_address
BASE_MAINNET_RPC_URL=your_mainnet_rpc_url

# Sepolia Testnet Configuration (for testing)
NEXT_PUBLIC_AIRDROP_VAULT_SEPOLIA=your_sepolia_airdrop_vault_address
NEXT_PUBLIC_ERC20_TOKEN_SEPOLIA=your_sepolia_erc20_token_address
BASE_SEPOLIA_RPC_URL=your_sepolia_rpc_url

# Signer Configuration
SIGNER_PRIVATE_KEY=your_signer_private_key

# SEO Configuration
GOOGLE_SITE_VERIFICATION=your_google_site_verification
EOF
    print_warning "Please edit the .env file with your actual configuration values before proceeding."
    print_status "You can edit it with: nano .env"
    read -p "Press Enter after you've configured the .env file..."
fi

# Validate environment variables
print_status "Validating environment variables..."
if ! validate_env_vars; then
    print_error "Environment variable validation failed. Please fix the issues above."
    exit 1
fi
print_success "Environment variables validated successfully!"

# Stop any existing containers
print_status "Stopping any existing BOTTA containers..."
docker-compose down --remove-orphans 2>/dev/null || true

# Remove any existing images to ensure fresh build
print_status "Removing old Docker images..."
docker rmi botta-dockerised-botta-app 2>/dev/null || true

# Build and start the application
print_status "Building Docker image..."
docker-compose build --no-cache

print_status "Starting BOTTA Web Application..."
docker-compose up -d

# Wait for the application to start
print_status "Waiting for application to start..."
sleep 10

# Check if the application is running
if docker-compose ps | grep -q "Up"; then
    print_success "BOTTA Web Application has been successfully installed and started!"
    print_success "Application is running at: http://localhost:3000"
    print_status "You can check the logs with: docker-compose logs -f"
    print_status "To stop the application: docker-compose down"
else
    print_error "Failed to start the application. Check the logs with: docker-compose logs"
    exit 1
fi

# Setup systemd service for auto-start on boot
print_status "Setting up auto-start on boot..."
if [ -f "botta-app.service" ]; then
    sudo cp botta-app.service /etc/systemd/system/
    sudo systemctl daemon-reload
    sudo systemctl enable botta-app.service
    print_success "Auto-start on boot has been configured!"
    print_status "The application will automatically start when the server reboots."
else
    print_warning "botta-app.service file not found. Auto-start on boot not configured."
fi

print_status "Installation completed successfully!"