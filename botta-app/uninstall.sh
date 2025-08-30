#!/bin/bash

# BOTTA Web Application - Docker Uninstall Script
# This script completely removes the BOTTA web application and all related Docker resources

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

# Function to ask for confirmation
confirm() {
    while true; do
        read -p "$1 (y/N): " yn
        case $yn in
            [Yy]* ) return 0;;
            [Nn]* ) return 1;;
            "" ) return 1;;
            * ) echo "Please answer yes or no.";;
        esac
    done
}

print_warning "BOTTA Web Application - Uninstall Script"
print_warning "This will completely remove the BOTTA application and all related Docker resources."
echo

# Check if Docker is installed
if ! command_exists docker; then
    print_error "Docker is not installed. Nothing to uninstall."
    exit 0
fi

# Check if docker-compose.yml exists
if [ ! -f "docker-compose.yml" ]; then
    print_warning "docker-compose.yml not found in current directory."
    print_status "Please run this script from the BOTTA application directory."
    exit 1
fi

# Confirmation prompt
if ! confirm "Are you sure you want to completely uninstall the BOTTA Web Application?"; then
    print_status "Uninstall cancelled."
    exit 0
fi

print_status "Starting BOTTA Web Application uninstall..."

# Stop and remove containers
print_status "Stopping and removing containers..."
docker-compose down --remove-orphans 2>/dev/null || true

# Remove Docker images
print_status "Removing Docker images..."
docker rmi botta-dockerised-botta-app 2>/dev/null || true

# Remove backup images
print_status "Removing backup images..."
docker images botta-backup --format "table {{.Repository}}:{{.Tag}}" | tail -n +2 | while read image; do
    if [ ! -z "$image" ]; then
        docker rmi "$image" 2>/dev/null || true
    fi
done

# Remove any dangling images
print_status "Removing dangling images..."
docker image prune -f

# Remove volumes (ask for confirmation)
if confirm "Do you want to remove Docker volumes (this will delete all data)?"; then
    print_status "Removing Docker volumes..."
    docker-compose down -v 2>/dev/null || true
    docker volume prune -f
fi

# Remove networks
print_status "Removing Docker networks..."
docker network prune -f

# Remove systemd service if it exists
print_status "Checking for systemd auto-start service..."
if systemctl list-unit-files | grep -q "botta-app.service"; then
    print_status "Found botta-app.service. Removing auto-start configuration..."
    sudo systemctl disable botta-app.service 2>/dev/null || true
    sudo systemctl stop botta-app.service 2>/dev/null || true
    sudo rm -f /etc/systemd/system/botta-app.service
    sudo systemctl daemon-reload
    print_success "Auto-start service removed successfully!"
else
    print_status "No auto-start service found."
fi

# Backup configuration files
if [ -f ".env" ]; then
    if confirm "Do you want to backup the .env file before removal?"; then
        BACKUP_DIR="$HOME/botta-backup-$(date +%Y%m%d_%H%M%S)"
        mkdir -p "$BACKUP_DIR"
        cp .env "$BACKUP_DIR/"
        print_success "Environment file backed up to: $BACKUP_DIR"
    fi
fi

# Remove application files (ask for confirmation)
if confirm "Do you want to remove all application files from this directory?"; then
    print_status "Removing application files..."
    
    # List of files to remove
    FILES_TO_REMOVE=(
        "Dockerfile"
        "docker-compose.yml"
        ".dockerignore"
        "install.sh"
        "update.sh"
        "uninstall.sh"
        "botta-app.service"
        "manage-autostart.sh"
    )
    
    for file in "${FILES_TO_REMOVE[@]}"; do
        if [ -f "$file" ]; then
            rm "$file"
            print_status "Removed: $file"
        fi
    done
    
    # Ask about .env file
    if [ -f ".env" ] && confirm "Remove .env file?"; then
        rm .env
        print_status "Removed: .env"
    fi
    
    # Ask about removing the entire directory if it's mostly empty
    REMAINING_FILES=$(ls -la | wc -l)
    if [ $REMAINING_FILES -le 5 ]; then  # Only . .. and maybe a few files left
        if confirm "Directory is mostly empty. Remove entire directory?"; then
            cd ..
            rm -rf "$(basename "$OLDPWD")"
            print_success "Removed entire application directory."
        fi
    fi
else
    print_status "Application files kept in current directory."
fi

# Final cleanup
print_status "Performing final Docker cleanup..."
docker system prune -f

# Check if any BOTTA-related containers are still running
BOTTA_CONTAINERS=$(docker ps -a --filter "name=botta" --format "table {{.Names}}" | tail -n +2)
if [ ! -z "$BOTTA_CONTAINERS" ]; then
    print_warning "Found remaining BOTTA containers:"
    echo "$BOTTA_CONTAINERS"
    if confirm "Remove these containers?"; then
        echo "$BOTTA_CONTAINERS" | xargs docker rm -f 2>/dev/null || true
    fi
fi

print_success "BOTTA Web Application has been successfully uninstalled!"
print_status "All Docker containers, images, and networks have been removed."

if [ -d "$BACKUP_DIR" ]; then
    print_status "Your configuration backup is available at: $BACKUP_DIR"
fi

print_status "Uninstall completed successfully!"