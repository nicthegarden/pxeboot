# PXE Boot Server with Web Management Interface

A self-contained, production-ready PXE boot server with integrated DHCP, TFTP, and web-based management interface. Deploy and manage network boot images (ISO, WIM, VHD, etc.) with ease.

## Features

✨ **Core Features**
- **Integrated DHCP Server** using dnsmasq
- **TFTP Server** for PXE boot file serving
- **Web Management Interface** on port 8080
- **File Upload** for ISO, WIM, IMG, VHD, VHDX images
- **Boot Menu Configuration** with PXE menu customization
- **Real-time Monitoring** of DHCP leases and system status
- **Multi-Architecture Support** (BIOS, UEFI 32-bit, UEFI 64-bit)
- **Firewall Integration** (ufw support)

## Directory Structure

```
/opt/pxeboot/
├── tftp/                    # TFTP server root - serves PXE bootfiles
│   ├── pxelinux.0          # BIOS bootloader
│   ├── ipxe.efi            # UEFI bootloader  
│   ├── menu.c32            # Menu system for PXE
│   ├── pxelinux.cfg/
│   │   └── default          # Boot menu configuration
│   └── ldlinux.c32
├── data/                   # Image storage
│   ├── iso/                # ISO images (Linux, Windows PE, etc.)
│   ├── wim/                # Windows WIM files
│   ├── images/             # Disk images (VHD, VHDX, IMG)
│   └── kernels/            # Kernel and initrd files
├── config/                 # Configuration files
│   └── dnsmasq.conf       # DHCP/DNS/TFTP configuration
└── logs/                   # Log files
    └── dnsmasq.log
```

## Installation

### Prerequisites

- **OS**: Linux (Ubuntu 20.04+ recommended)
- **Root access** (required for DHCP/TFTP ports)
- **Disk space**: Minimum 10GB for images
- **Network**: Dedicated NIC or managed network

### Quick Install

```bash
# Clone or download the PXE server
cd /path/to/PxeBoot

# Run installation (requires sudo)
sudo bash scripts/install.sh
```

The installer will:
- ✓ Check system requirements
- ✓ Install dependencies (Node.js, dnsmasq)
- ✓ Create directory structure
- ✓ Download boot files (pxelinux, ipxe)
- ✓ Set up systemd service
- ✓ Configure firewall rules

### Manual Installation

```bash
# 1. Install dependencies
sudo apt-get update
sudo apt-get install -y nodejs npm dnsmasq curl

# 2. Install Node packages
npm install

# 3. Create directories
sudo mkdir -p /opt/pxeboot/{tftp,data/{iso,wim,images,kernels},config,logs}

# 4. Set permissions
sudo chown -R $USER:$USER /opt/pxeboot
sudo chmod -R 755 /opt/pxeboot

# 5. Copy configuration
sudo cp config/dnsmasq.conf.template /opt/pxeboot/config/dnsmasq.conf
```

## Quick Start

### Option 1: Using systemd (Recommended)

```bash
# Start service
sudo systemctl start pxeboot-server

# Enable on boot
sudo systemctl enable pxeboot-server

# Check status
sudo systemctl status pxeboot-server

# View logs
sudo journalctl -u pxeboot-server -f
```

### Option 2: Using startup script

```bash
sudo bash scripts/startup.sh
```

### Option 3: Manual start

```bash
sudo npm start
```

## Web Interface

Access the management dashboard at: **http://localhost:8080**

### Dashboard
- System status (DHCP running/stopped)
- Server uptime
- Disk usage
- Active DHCP leases
- Quick action buttons (Start/Stop/Restart DHCP)

### Images Tab
- Upload ISO, WIM, IMG, VHD, VHDX files
- Manage boot images
- View file sizes and modification dates
- Delete images

### DHCP Configuration
- Edit dnsmasq configuration
- Modify DHCP range, DNS, routing
- Configure DHCP options
- Real-time validation

### PXE Configuration
- Create/edit PXE boot menu
- Configure boot entries
- Set boot options per architecture

### Documentation
- Getting started guide
- Common tasks
- Troubleshooting
- Example configurations

## Adding Boot Images

### Step-by-Step Guide

1. **Access Web UI**: Navigate to `http://localhost:8080`

2. **Go to Images Tab**: Click the "🖼️ Images" button

3. **Upload Files**: 
   - Drag and drop into the upload area
   - Or click to browse and select files
   - Maximum 10GB per file

4. **Supported Formats**:
   ```
   ISO images     → /opt/pxeboot/data/iso/
   WIM files      → /opt/pxeboot/data/wim/
   VHD/VHDX/IMG   → /opt/pxeboot/data/images/
   Kernels/Initrd → /opt/pxeboot/data/kernels/
   ```

5. **Update PXE Menu**:
   - Go to "⚙️ PXE Config" tab
   - Add boot entry for your image
   - Save configuration

### Example PXE Menu Entry

```
LABEL Ubuntu Live
  MENU LABEL Ubuntu 22.04 Live
  KERNEL /kernels/ubuntu-vmlinuz
  APPEND initrd=/kernels/ubuntu-initrd.img boot=casper

LABEL Windows PE
  MENU LABEL Windows PE
  KERNEL /ipxe.efi
```

## Configuration

### DHCP Configuration (dnsmasq.conf)

**Key Settings:**

```conf
# DHCP range and options
dhcp-range=192.168.1.100,192.168.1.254,255.255.255.0,12h
dhcp-option=option:router,192.168.1.1
dhcp-option=option:dns-server,8.8.8.8,8.8.4.4

# TFTP configuration
enable-tftp
tftp-root=/opt/pxeboot/tftp
tftp-secure

# PXE boot files
dhcp-boot=pxelinux.0,,192.168.1.1
```

**Change DHCP Range:**

1. Edit `/opt/pxeboot/config/dnsmasq.conf`
2. Modify `dhcp-range` line
3. Restart dnsmasq via web UI or `sudo systemctl restart pxeboot-server`

### PXE Boot Menu Configuration

The PXE menu is stored in `/opt/pxeboot/tftp/pxelinux.cfg/default`

**Format**: syslinux/pxelinux menu format

```
DEFAULT menu.c32
MENU TITLE My PXE Boot Menu
TIMEOUT 50
PROMPT 0

LABEL Windows10
  MENU LABEL Windows 10 Install
  KERNEL ipxe.efi

LABEL Linux
  MENU LABEL Linux Live
  KERNEL vmlinuz
  APPEND initrd=initrd.img

LABEL Local
  MENU LABEL Boot Local Disk
  LOCALBOOT 0
```

## Network Setup

### Network Interface Configuration

By default, the server listens on all interfaces. To restrict to specific interface:

```bash
# Edit dnsmasq configuration
sudo nano /opt/pxeboot/config/dnsmasq.conf

# Add interface binding
interface=eth0
listen-address=192.168.1.1
```

### Firewall Rules

If using UFW firewall:

```bash
# DHCP ports
sudo ufw allow 67/udp
sudo ufw allow 68/udp

# TFTP
sudo ufw allow 69/udp

# Web UI
sudo ufw allow 8080/tcp
```

### Static IP Assignment

Edit dnsmasq.conf to assign static IPs to specific MACs:

```conf
# Static DHCP lease
dhcp-host=aa:bb:cc:dd:ee:ff,computer-name,192.168.1.150,12h
```

## Troubleshooting

### DHCP Not Working

**Check if dnsmasq is running:**
```bash
sudo systemctl status pxeboot-server
sudo pgrep -f dnsmasq
```

**View dnsmasq logs:**
```bash
sudo tail -f /opt/pxeboot/logs/dnsmasq.log
```

**Restart service:**
```bash
sudo systemctl restart pxeboot-server
```

### PXE Boot Not Starting

1. **Verify TFTP files exist:**
   ```bash
   ls -la /opt/pxeboot/tftp/
   ```

2. **Check TFTP directory permissions:**
   ```bash
   sudo chmod -R 755 /opt/pxeboot/tftp/
   ```

3. **Verify PXE menu configuration:**
   ```bash
   cat /opt/pxeboot/tftp/pxelinux.cfg/default
   ```

### Port 8080 Already in Use

**Find process using port:**
```bash
sudo lsof -i :8080
```

**Use different port:**
```bash
PORT=8081 sudo npm start
# Or in systemd service, set PORT environment variable
```

### High Disk Usage

**Check what's using space:**
```bash
du -sh /opt/pxeboot/data/*
```

**Delete old images via web UI or:**
```bash
rm /opt/pxeboot/data/iso/old-image.iso
```

### DHCP Lease Issues

**View current leases:**
```bash
cat /var/lib/misc/dnsmasq.leases
```

**Clear old leases (requires restart):**
```bash
sudo rm /var/lib/misc/dnsmasq.leases
sudo systemctl restart pxeboot-server
```

## Common Tasks

### Upload Windows WIM File

1. Go to Images tab
2. Drag Windows.wim into upload area
3. File will be stored in `/opt/pxeboot/data/wim/`
4. Edit PXE Config to add boot entry
5. Reference in boot menu: `APPEND root=/wim/Windows.wim`

### Create Custom Boot Menu

1. Navigate to PXE Config tab
2. Edit the configuration
3. Add new LABEL entries for each boot option
4. Set KERNEL and APPEND lines
5. Save configuration

### Schedule Server Restart

```bash
# Restart at specific time
echo "0 3 * * * /opt/pxeboot/scripts/startup.sh" | sudo crontab -
```

### Monitor Active Connections

```bash
# View DHCP leases in real-time
sudo watch -n 1 'cat /var/lib/misc/dnsmasq.leases'

# Monitor dnsmasq
sudo watch -n 1 'ps aux | grep dnsmasq'
```

## Security Considerations

⚠️ **Important Security Notes:**

1. **Run with minimal privileges** (setup user: `pxeboot`)
2. **Restrict network access** if exposed to internet
3. **Use firewall** to limit DHCP/TFTP access
4. **Validate image sources** before uploading
5. **Backup configuration** regularly
6. **Use HTTPS** if accessing over network (reverse proxy recommended)

### Production Setup (Reverse Proxy with SSL)

Example nginx configuration:

```nginx
server {
    listen 443 ssl http2;
    server_name pxe.example.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Advanced Configuration

### Custom TFTP Files

Place additional files in `/opt/pxeboot/tftp/`:
- Boot loaders
- Kernel images
- Configuration files
- Utilities

### Integrate with Existing DHCP

If you have another DHCP server:

1. Disable dnsmasq DHCP
2. Configure your DHCP to serve PXE boot files:
   ```
   next-server: <PXE-server-IP>
   filename: pxelinux.0
   ```
3. dnsmasq will still serve TFTP on port 69

### Multi-Boot Environments

Use MAC-based boot entries:

```conf
# dnsmasq.conf
dhcp-host=aa:bb:cc:dd:ee:ff,ignore  # Skip for this MAC
dhcp-host=xx:yy:zz:00:11:22,,192.168.1.100  # Force IP
```

## Performance Optimization

**For large deployments:**

1. Increase DHCP timeout
2. Tune cache settings
3. Monitor system resources
4. Use SSD for image storage
5. Separate DHCP and TFTP if needed

```conf
# Increase cache
cache-size=2000

# Optimize DHCP
dhcp-authoritative
dhcp-rapid-commit
```

## Environment Variables

```bash
# Port for web UI
PORT=8080

# TFTP root directory
TFTP_ROOT=/opt/pxeboot/tftp

# Data storage directory
DATA_ROOT=/opt/pxeboot/data

# Configuration directory
CONFIG_DIR=/opt/pxeboot/config

# Node environment
NODE_ENV=production
```

## API Reference

### Status Endpoints

```
GET /api/status              - Server status
GET /api/dhcp-leases        - Active DHCP leases
GET /api/images             - Available boot images
```

### Configuration Endpoints

```
GET    /api/config/dhcp     - Get DHCP config
POST   /api/config/dhcp     - Update DHCP config
GET    /api/config/pxe      - Get PXE config
POST   /api/config/pxe      - Update PXE config
```

### File Management

```
POST   /api/upload          - Upload image file
DELETE /api/images/:type/:filename - Delete image
```

### Service Control

```
POST /api/services/start    - Start service
POST /api/services/stop     - Stop service
POST /api/services/restart  - Restart service
```

## Systemd Service

**Service file location:** `/etc/systemd/system/pxeboot-server.service`

**Common commands:**

```bash
sudo systemctl start pxeboot-server
sudo systemctl stop pxeboot-server
sudo systemctl restart pxeboot-server
sudo systemctl enable pxeboot-server      # Start on boot
sudo systemctl disable pxeboot-server     # Don't start on boot
sudo systemctl status pxeboot-server
sudo journalctl -u pxeboot-server -f
```

## Logs

**Log locations:**

```
dnsmasq logs:     /opt/pxeboot/logs/dnsmasq.log
Node.js output:   journalctl -u pxeboot-server
System logs:      /var/log/syslog
```

**View live logs:**

```bash
sudo tail -f /opt/pxeboot/logs/dnsmasq.log
sudo journalctl -u pxeboot-server -f
```

## Contributing & Support

- **Issues**: Report bugs or feature requests
- **Documentation**: Help improve guides
- **Security**: Responsible disclosure

## License

MIT License - See LICENSE file

## Version

Current Version: 1.0.0

---

**Need help?** Check the Documentation tab in the web interface for more details.
