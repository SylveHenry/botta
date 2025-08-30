# BOTTA Web Application - Docker Deployment Guide

This guide provides instructions for deploying the BOTTA web application using Docker on an Ubuntu server.

## Prerequisites

- Ubuntu Server with Docker installed
- Docker Compose installed
- Port 3000 available on the host system
- Git (optional, for updates)

## One cmmand start-up

```bash
cd botta-app
chmod +x *.sh
./install.sh
```

## Quick Start

### 1. Initial Installation

```bash
# Make scripts executable (on Ubuntu server)
chmod +x install.sh update.sh uninstall.sh

# Run the installation script
./install.sh
```

The install script will:
- Check system requirements
- Create a template `.env` file if it doesn't exist
- Build the Docker image
- Start the application
- Perform health checks

### 2. Configuration

Before running the application, you need to configure the `.env` file with your actual values:

```bash
nano .env
```

Required environment variables:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/botta
DATABASE_NAME=botta

# Application URLs
NEXT_PUBLIC_APP_URL=http://your-domain.com
NEXT_PUBLIC_REDIRECT_URI=http://your-domain.com/api/auth/twitter/callback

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

# Signer Configuration
SIGNER_PRIVATE_KEY=your_signer_private_key

# SEO Configuration
GOOGLE_SITE_VERIFICATION=your_google_site_verification
```

## Deployment Scripts

### Install Script (`install.sh`)

Automated installation script that:
- Checks system requirements
- Creates environment file template
- Builds and starts the application
- Performs health checks

```bash
./install.sh
```

### Update Script (`update.sh`)

Automated update script that:
- Backs up current configuration
- Pulls latest changes (if using git)
- Rebuilds the application
- Performs rolling update with rollback capability

```bash
./update.sh
```

### Uninstall Script (`uninstall.sh`)

Complete removal script that:
- Stops all containers
- Removes Docker images and volumes
- Backs up configuration files
- Cleans up system resources

```bash
./uninstall.sh
```

## Manual Docker Commands

### Build and Start

```bash
# Build the image
docker-compose build

# Start the application
docker-compose up -d

# View logs
docker-compose logs -f
```

### Management Commands

```bash
# Check status
docker-compose ps

# Stop the application
docker-compose down

# Restart the application
docker-compose restart

# View real-time logs
docker-compose logs -f botta-app

# Execute commands in container
docker-compose exec botta-app sh
```

## Network Configuration

The application is configured to use **host networking mode** as requested:

- No port mapping required
- Application runs directly on host port 3000
- No network bridging needed
- Optimal performance for single-application deployment

## File Structure

```
botta-dockerised/
├── Dockerfile              # Multi-stage Docker build
├── docker-compose.yml      # Docker Compose configuration
├── .dockerignore          # Docker build context optimization
├── install.sh             # Automated installation script
├── update.sh              # Automated update script
├── uninstall.sh           # Automated cleanup script
├── .env                   # Environment variables (create from template)
└── DOCKER_DEPLOYMENT.md   # This documentation
```

## Docker Configuration Details

### Dockerfile Features

- **Multi-stage build** for optimized image size
- **Node.js 18 Alpine** base image for security and size
- **Standalone output** for optimal Docker deployment
- **Non-root user** for security
- **Health checks** for monitoring

### Docker Compose Features

- **Host networking** mode (no port mapping)
- **Automatic restart** policy
- **Health checks** with retry logic
- **Log rotation** to prevent disk space issues
- **Environment file** support

## Monitoring and Logs

### View Application Logs

```bash
# Real-time logs
docker-compose logs -f

# Last 100 lines
docker-compose logs --tail=100

# Logs for specific service
docker-compose logs botta-app
```

### Health Monitoring

The application includes built-in health checks:

```bash
# Check container health
docker-compose ps

# Manual health check
curl http://localhost:3000
```

## Troubleshooting

### Common Issues

1. **Port 3000 already in use**
   ```bash
   sudo netstat -tulpn | grep :3000
   sudo kill -9 <PID>
   ```

2. **Permission denied on scripts**
   ```bash
   chmod +x *.sh
   ```

3. **Docker service not running**
   ```bash
   sudo systemctl start docker
   sudo systemctl enable docker
   ```

4. **Application not responding**
   ```bash
   docker-compose logs botta-app
   docker-compose restart
   ```

### Debug Mode

To run in debug mode with more verbose logging:

```bash
# Add to .env file
NODE_ENV=development

# Restart application
docker-compose restart
```

## Security Considerations

- Environment variables are loaded from `.env` file
- Application runs as non-root user inside container
- Host networking provides direct access (ensure firewall is configured)
- Regular updates recommended for security patches

## Performance Optimization

- Multi-stage Docker build reduces image size
- Standalone Next.js output for optimal performance
- Host networking eliminates network overhead
- Log rotation prevents disk space issues

## Backup and Recovery

### Backup Configuration

```bash
# Backup environment file
cp .env .env.backup.$(date +%Y%m%d)

# Backup entire application
tar -czf botta-backup-$(date +%Y%m%d).tar.gz .
```

### Recovery

```bash
# Restore from backup
tar -xzf botta-backup-YYYYMMDD.tar.gz

# Restore and restart
./install.sh
```

## Support

For issues and support:

1. Check application logs: `docker-compose logs`
2. Verify environment configuration
3. Ensure all required services are running
4. Check system resources (disk space, memory)

---

**Note**: This deployment is optimized for Ubuntu servers with Docker. The scripts handle all automation, but manual Docker commands are available for advanced users.