#!/bin/bash

# BOTTA Web Application - Docker Update Script
# This script automates the update process for the BOTTA web application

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

print_status "Starting BOTTA Web Application update..."

# Check if Docker is installed and running
if ! command_exists docker; then
    print_error "Docker is not installed. Please install Docker first."
    exit 1
fi

if ! systemctl is-active --quiet docker; then
    print_error "Docker service is not running. Please start Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
    print_error "Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if docker-compose.yml exists
if [ ! -f "docker-compose.yml" ]; then
    print_error "docker-compose.yml not found. Please run this script from the application directory."
    exit 1
fi

# Validate environment variables
print_status "Validating environment variables..."
if ! validate_env_vars; then
    print_error "Environment variable validation failed. Please fix the issues above."
    exit 1
fi
print_success "Environment variables validated successfully!"

# Backup current .env file if it exists
if [ -f ".env" ]; then
    print_status "Backing up current .env file..."
    cp .env .env.backup.$(date +%Y%m%d_%H%M%S)
    print_success "Environment file backed up successfully."
fi

# Check if the application is currently running
if docker-compose ps | grep -q "Up"; then
    print_status "Application is currently running. Creating backup..."
    
    # Create a backup of current running container (optional)
    CONTAINER_ID=$(docker-compose ps -q botta-app)
    if [ ! -z "$CONTAINER_ID" ]; then
        print_status "Creating container backup..."
        docker commit $CONTAINER_ID botta-backup:$(date +%Y%m%d_%H%M%S)
        print_success "Container backup created successfully."
    fi
    
    print_status "Stopping current application..."
    docker-compose down
else
    print_status "Application is not currently running."
fi

# Pull latest changes (if using git)
if [ -d ".git" ]; then
    print_status "Pulling latest changes from repository..."
    git pull origin main 2>/dev/null || git pull origin master 2>/dev/null || print_warning "Could not pull from git repository."
fi

# Remove old images to force rebuild
print_status "Removing old Docker images..."
docker rmi botta-dockerised-botta-app 2>/dev/null || true

# Clean up unused Docker resources
print_status "Cleaning up unused Docker resources..."
docker system prune -f

# Rebuild the application with latest code
print_status "Rebuilding Docker image with latest code..."
docker-compose build --no-cache

# Start the updated application
print_status "Starting updated BOTTA Web Application..."
docker-compose up -d

# Wait for the application to start
print_status "Waiting for application to start..."
sleep 15

# Health check
print_status "Performing health check..."
for i in {1..30}; do
    if curl -f http://localhost:3000 >/dev/null 2>&1; then
        print_success "Application is responding successfully!"
        break
    elif [ $i -eq 30 ]; then
        print_error "Application failed to start properly. Check logs with: docker-compose logs"
        print_status "Rolling back to previous version..."
        
        # Attempt rollback
        docker-compose down
        BACKUP_IMAGE=$(docker images botta-backup --format "table {{.Repository}}:{{.Tag}}" | tail -n 1 | grep -v "REPOSITORY")
        if [ ! -z "$BACKUP_IMAGE" ]; then
            print_status "Rolling back to: $BACKUP_IMAGE"
            docker tag $BACKUP_IMAGE botta-dockerised-botta-app:latest
            docker-compose up -d
            print_warning "Rolled back to previous version. Please check the application logs."
        fi
        exit 1
    else
        print_status "Waiting for application to respond... ($i/30)"
        sleep 2
    fi
done

# Display status
print_success "BOTTA Web Application has been successfully updated!"
print_success "Application is running at: http://localhost:3000"
print_status "You can check the logs with: docker-compose logs -f"
print_status "To view running containers: docker-compose ps"

# Clean up old backup images (keep only last 3)
print_status "Cleaning up old backup images..."
docker images botta-backup --format "table {{.Repository}}:{{.Tag}}" | tail -n +2 | tail -n +4 | while read image; do
    if [ ! -z "$image" ]; then
        docker rmi "$image" 2>/dev/null || true
    fi
done

print_status "Update completed successfully!"