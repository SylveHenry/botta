#!/bin/bash

# BOTTA Web Application Auto-start Management Script
# This script helps manage the auto-start functionality for BOTTA webapp

# Color codes for output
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

# Function to check if service exists
service_exists() {
    systemctl list-unit-files | grep -q "botta-app.service"
}

# Function to enable auto-start
enable_autostart() {
    print_status "Enabling auto-start on boot..."
    
    if [ ! -f "botta-app.service" ]; then
        print_error "botta-app.service file not found in current directory."
        return 1
    fi
    
    sudo cp botta-app.service /etc/systemd/system/
    sudo systemctl daemon-reload
    sudo systemctl enable botta-app.service
    
    print_success "Auto-start on boot has been enabled!"
    print_status "The BOTTA webapp will automatically start when the server reboots."
}

# Function to disable auto-start
disable_autostart() {
    print_status "Disabling auto-start on boot..."
    
    if ! service_exists; then
        print_warning "botta-app.service is not installed."
        return 1
    fi
    
    sudo systemctl disable botta-app.service
    sudo systemctl daemon-reload
    
    print_success "Auto-start on boot has been disabled!"
    print_status "The BOTTA webapp will no longer start automatically on server reboot."
}

# Function to check status
check_status() {
    print_status "Checking auto-start status..."
    
    if ! service_exists; then
        print_warning "botta-app.service is not installed."
        print_status "Auto-start is not configured."
        return 1
    fi
    
    if systemctl is-enabled botta-app.service >/dev/null 2>&1; then
        print_success "Auto-start is ENABLED."
        print_status "The BOTTA webapp will start automatically on server reboot."
    else
        print_warning "Auto-start is DISABLED."
        print_status "The BOTTA webapp will not start automatically on server reboot."
    fi
    
    # Check if service is currently active
    if systemctl is-active botta-app.service >/dev/null 2>&1; then
        print_status "Service is currently ACTIVE."
    else
        print_status "Service is currently INACTIVE."
    fi
}

# Function to remove auto-start completely
remove_autostart() {
    print_status "Removing auto-start service..."
    
    if ! service_exists; then
        print_warning "botta-app.service is not installed."
        return 1
    fi
    
    sudo systemctl disable botta-app.service 2>/dev/null || true
    sudo systemctl stop botta-app.service 2>/dev/null || true
    sudo rm -f /etc/systemd/system/botta-app.service
    sudo systemctl daemon-reload
    
    print_success "Auto-start service has been completely removed!"
}

# Main menu
show_menu() {
    echo ""
    echo "=== BOTTA Web Application Auto-start Manager ==="
    echo "1. Enable auto-start on boot"
    echo "2. Disable auto-start on boot"
    echo "3. Check auto-start status"
    echo "4. Remove auto-start service"
    echo "5. Exit"
    echo ""
}

# Main script logic
if [ $# -eq 0 ]; then
    # Interactive mode
    while true; do
        show_menu
        read -p "Please select an option (1-5): " choice
        
        case $choice in
            1)
                enable_autostart
                ;;
            2)
                disable_autostart
                ;;
            3)
                check_status
                ;;
            4)
                read -p "Are you sure you want to remove the auto-start service? (y/N): " confirm
                if [[ $confirm =~ ^[Yy]$ ]]; then
                    remove_autostart
                fi
                ;;
            5)
                print_status "Goodbye!"
                exit 0
                ;;
            *)
                print_error "Invalid option. Please select 1-5."
                ;;
        esac
        
        echo ""
        read -p "Press Enter to continue..."
    done
else
    # Command line mode
    case $1 in
        "enable")
            enable_autostart
            ;;
        "disable")
            disable_autostart
            ;;
        "status")
            check_status
            ;;
        "remove")
            remove_autostart
            ;;
        *)
            echo "Usage: $0 [enable|disable|status|remove]"
            echo "  enable  - Enable auto-start on boot"
            echo "  disable - Disable auto-start on boot"
            echo "  status  - Check current auto-start status"
            echo "  remove  - Remove auto-start service completely"
            echo ""
            echo "Run without arguments for interactive mode."
            exit 1
            ;;
    esac
fi