# BOTTA Web Application - Auto-Restart Configuration

This document explains how the BOTTA web application is configured to automatically restart when the server reboots.

## Overview

The BOTTA web application uses a combination of Docker's restart policies and systemd services to ensure the application automatically starts when the server boots up.

## Components

### 1. Docker Restart Policy

The `docker-compose.yml` file includes a restart policy:

```yaml
services:
  botta-app:
    restart: unless-stopped
```

This ensures that:
- The container restarts automatically if it crashes
- The container restarts when Docker daemon starts
- The container won't restart if it was manually stopped

### 2. Systemd Service

A systemd service (`botta-app.service`) is created to start Docker Compose when the system boots:

```ini
[Unit]
Description=BOTTA Web Application
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/root/botta-app
ExecStart=/usr/local/bin/docker-compose up -d
ExecStop=/usr/local/bin/docker-compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

## Automatic Setup

When you run the installation script (`./install.sh`), the auto-restart functionality is automatically configured:

1. The systemd service file is copied to `/etc/systemd/system/`
2. The systemd daemon is reloaded
3. The service is enabled to start on boot

## Manual Management

You can manually manage the auto-restart functionality using the provided management script:

### Interactive Mode

```bash
./manage-autostart.sh
```

This will show you a menu with options to:
1. Enable auto-start on boot
2. Disable auto-start on boot
3. Check auto-start status
4. Remove auto-start service
5. Exit

### Command Line Mode

```bash
# Enable auto-start
./manage-autostart.sh enable

# Disable auto-start
./manage-autostart.sh disable

# Check status
./manage-autostart.sh status

# Remove service completely
./manage-autostart.sh remove
```

## Manual systemd Commands

You can also use standard systemd commands:

```bash
# Check service status
sudo systemctl status botta-app.service

# Enable auto-start
sudo systemctl enable botta-app.service

# Disable auto-start
sudo systemctl disable botta-app.service

# Start service manually
sudo systemctl start botta-app.service

# Stop service manually
sudo systemctl stop botta-app.service

# View service logs
sudo journalctl -u botta-app.service -f
```

## Verification

To verify that auto-restart is working:

1. **Check service status:**
   ```bash
   ./manage-autostart.sh status
   ```

2. **Test restart:**
   ```bash
   sudo reboot
   ```
   After the server comes back online, check if the application is running:
   ```bash
   docker-compose ps
   curl http://localhost:3000
   ```

## Troubleshooting

### Service Not Starting

1. Check service status:
   ```bash
   sudo systemctl status botta-app.service
   ```

2. Check service logs:
   ```bash
   sudo journalctl -u botta-app.service -n 50
   ```

3. Verify Docker is running:
   ```bash
   sudo systemctl status docker
   ```

### Application Not Accessible

1. Check if containers are running:
   ```bash
   docker-compose ps
   ```

2. Check application logs:
   ```bash
   docker-compose logs -f
   ```

3. Check if port 3000 is accessible:
   ```bash
   netstat -tulpn | grep :3000
   ```

## Uninstallation

When you run the uninstall script (`./uninstall.sh`), the auto-restart service is automatically removed:

1. The service is disabled and stopped
2. The service file is removed from `/etc/systemd/system/`
3. The systemd daemon is reloaded

## Security Considerations

- The systemd service runs with root privileges to manage Docker containers
- Ensure your `.env` file has proper permissions (600) to protect sensitive data
- The service file contains paths that should be verified for your specific installation

## Notes

- The service assumes the application is installed in `/root/botta-app`
- Docker Compose must be available at `/usr/local/bin/docker-compose`
- The service will wait for Docker to be ready before starting
- If you move the application directory, you'll need to update the service file