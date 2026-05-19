# PXE Boot Server - Complete Setup & Management Guide

## Table of Contents
1. [System Architecture](#system-architecture)
2. [Installation Methods](#installation-methods)
3. [File Types & Locations](#file-types--locations)
4. [Adding Boot Images](#adding-boot-images)
5. [PXE Menu Configuration](#pxe-menu-configuration)
6. [DHCP Configuration](#dhcp-configuration)
7. [Web Interface Guide](#web-interface-guide)
8. [API Reference](#api-reference)
9. [Troubleshooting](#troubleshooting)

---

## System Architecture

### Components

```
┌─────────────────────────────────────────────────┐
│         PXE Boot Server (Your Machine)          │
├─────────────────────────────────────────────────┤
│  Port 8080                                      │
│  ┌─────────────────────────────────────────┐   │
│  │  Web Management Interface (Node.js)     │   │
│  │  - Upload images                        │   │
│  │  - Configure boot menu                  │   │
│  │  - Monitor DHCP leases                  │   │
│  └─────────────────────────────────────────┘   │
│                      │                          │
│  ┌─────────────────────────────────────────┐   │
│  │  dnsmasq (DHCP + TFTP)                  │   │
│  │  - DHCP: Assign IPs (Port 67/68 UDP)    │   │
│  │  - TFTP: Serve boot files (Port 69)     │   │
│  │  - DNS: Optional DNS service            │   │
│  └─────────────────────────────────────────┘   │
│           ↓                    ↓                │
│    /opt/pxeboot/         /opt/pxeboot/         │
│    config/               tftp/data/             │
│    dnsmasq.conf          Boot files  Images     │
└─────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────┐
│         Network                                 │
├─────────────────────────────────────────────────┤
│         ↑
│    PXE Clients
│    (Connect via Network Boot)
└─────────────────────────────────────────────────┘
```

### Service Ports

| Service | Port | Protocol | Purpose |
|---------|------|----------|---------|
| Web UI | 8080 | TCP | Management interface |
| DHCP Server | 67 | UDP | Issue IP addresses |
| DHCP Client | 68 | UDP | Receive IP addresses |
| TFTP Server | 69 | UDP | Serve PXE files |

---

## Installation Methods

### Method 1: Automated Installation (Recommended)

```bash
cd /home/edve/PxeBoot
sudo bash scripts/install.sh
```

**What it does:**
- Installs Node.js, npm, dnsmasq
- Creates `/opt/pxeboot` directory structure
- Downloads boot files (pxelinux, ipxe)
- Sets up systemd service
- Configures firewall (ufw)

### Method 2: Docker (Coming Soon)

```bash
docker build -t pxe-server .
docker run -d \
  -p 8080:8080 \
  -p 67:67/udp \
  -p 69:69/udp \
  -v /opt/pxeboot/data:/opt/pxeboot/data \
  pxe-server
```

### Method 3: Manual Setup

```bash
# 1. Install prerequisites
sudo apt-get update
sudo apt-get install -y nodejs npm dnsmasq

# 2. Create directories
sudo mkdir -p /opt/pxeboot/{tftp,data/{iso,wim,images,kernels},config,logs}

# 3. Install Node dependencies
cd /home/edve/PxeBoot
npm install

# 4. Copy configurations
sudo cp config/dnsmasq.conf.template /opt/pxeboot/config/dnsmasq.conf

# 5. Set permissions
sudo chown -R $USER:$USER /opt/pxeboot
sudo chmod -R 755 /opt/pxeboot

# 6. Start services
sudo npm start
```

---

## File Types & Locations

### Supported Boot Image Formats

#### ISO Images
- **Location**: `/opt/pxeboot/data/iso/`
- **Examples**: Ubuntu, Debian, CentOS, Windows PE
- **Size**: Typically 1-5GB
- **Format**: International Organization for Standardization
- **Upload via**: Web UI or SCP
- **PXE Reference**: `root=/iso/filename.iso`

```bash
# Example: Upload Ubuntu ISO
scp ubuntu-22.04-live-server-amd64.iso user@server:/opt/pxeboot/data/iso/
```

#### WIM Files (Windows)
- **Location**: `/opt/pxeboot/data/wim/`
- **Examples**: Windows 10, Windows 11, Windows Server
- **Size**: Typically 3-8GB
- **Format**: Windows Imaging Format
- **Tools Needed**: wimlib, ImageX
- **Upload via**: Web UI or SCP
- **PXE Reference**: `root=/wim/filename.wim`

```bash
# Example: Upload Windows WIM
scp Windows10.wim user@server:/opt/pxeboot/data/wim/
```

#### VHD/VHDX Disk Images
- **Location**: `/opt/pxeboot/data/images/`
- **Examples**: Hyper-V images, Azure VHD
- **Size**: Variable (can be 30GB+)
- **Format**: Virtual Hard Disk (Microsoft)
- **Tools Needed**: libvirt, QEMU
- **Upload via**: SCP (too large for web UI often)
- **Note**: May need conversion to boot via PXE

```bash
# Example: Upload VHD
scp virtual-disk.vhd user@server:/opt/pxeboot/data/images/
```

#### IMG Images
- **Location**: `/opt/pxeboot/data/images/`
- **Examples**: Raspberry Pi, embedded Linux
- **Size**: Typically 500MB-2GB
- **Format**: Raw disk image
- **Upload via**: Web UI or SCP

#### Kernels & Initrd
- **Location**: `/opt/pxeboot/data/kernels/`
- **Purpose**: Linux kernel + initial ramdisk
- **Files**: `vmlinuz` (kernel), `initrd.img` (ramdisk)
- **Size**: Kernel 5-10MB, Initrd 50-500MB
- **Extract From**: ISO or build custom
- **Usage**: Direct kernel boot without full ISO

```bash
# Example: Extract kernel from Ubuntu ISO
sudo mount -o loop ubuntu.iso /mnt
cp /mnt/boot/vmlinuz-* /opt/pxeboot/data/kernels/vmlinuz
cp /mnt/initrd.img /opt/pxeboot/data/kernels/initrd.img
sudo umount /mnt
```

#### Boot Loaders (TFTP Root)
- **Location**: `/opt/pxeboot/tftp/`
- **Files**:
  - `pxelinux.0` - BIOS bootloader (legacy)
  - `ipxe.efi` - UEFI bootloader
  - `menu.c32` - PXE menu system
  - `ldlinux.c32` - Library for pxelinux

---

## Adding Boot Images

### Via Web Interface (Easiest)

1. **Open Web UI**: `http://localhost:8080`
2. **Navigate**: Click "🖼️ Images" tab
3. **Upload**:
   - Drag and drop into upload area
   - Or click to browse and select
   - Maximum 10GB per file
4. **Wait**: Progress bar shows upload status
5. **Verify**: File appears in list
6. **Reference**: Note the filename for PXE menu

### Via SSH/SCP (Fastest for Large Files)

```bash
# Copy single file
scp ubuntu.iso user@server:/opt/pxeboot/data/iso/

# Copy entire directory
scp -r /local/iso/ user@server:/opt/pxeboot/data/

# Batch upload with rsync
rsync -avz /local/iso/* user@server:/opt/pxeboot/data/iso/

# Monitor large uploads
rsync --progress -avz ubuntu.iso user@server:/opt/pxeboot/data/iso/
```

### Via Direct File Transfer

```bash
# Over SSH shell
scp -C large-file.iso user@server:/opt/pxeboot/data/iso/

# With compression (slower but smaller)
scp -C *.iso user@server:/opt/pxeboot/data/iso/

# With multiple threads (parallel-scp)
parallel-scp -h hosts.txt file.iso /opt/pxeboot/data/iso/
```

### Extract Files from ISO

```bash
# Mount ISO temporarily
sudo mount -o loop ubuntu.iso /mnt
cp /mnt/boot/vmlinuz-* /opt/pxeboot/data/kernels/ubuntu-vmlinuz
cp /mnt/initrd.img /opt/pxeboot/data/kernels/ubuntu-initrd.img
sudo umount /mnt

# Or use isoinfo
isoinfo -R -f -i ubuntu.iso | head -20
```

---

## PXE Menu Configuration

### File Location
`/opt/pxeboot/tftp/pxelinux.cfg/default`

### Edit Methods

#### Method 1: Web UI
- Go to "⚙️ PXE Config" tab
- Edit textarea directly
- Click "Save Configuration"

#### Method 2: SSH Editor
```bash
sudo nano /opt/pxeboot/tftp/pxelinux.cfg/default
```

#### Method 3: Programmatically
```bash
cat > /opt/pxeboot/tftp/pxelinux.cfg/default << 'EOF'
DEFAULT menu.c32
MENU TITLE My PXE Boot Menu
TIMEOUT 50
PROMPT 0

LABEL Ubuntu
  MENU LABEL Ubuntu 22.04 Live
  KERNEL /kernels/ubuntu-vmlinuz
  APPEND initrd=/kernels/ubuntu-initrd.img boot=casper

LABEL Windows
  MENU LABEL Windows PE
  KERNEL /ipxe.efi

LABEL Local
  MENU LABEL Boot Local Disk
  LOCALBOOT 0
EOF
```

### PXE Menu Syntax

#### Basic Structure
```
DEFAULT <default-label>           # Default boot option
MENU TITLE <title>               # Menu title
TIMEOUT <milliseconds>           # Timeout before default boots
PROMPT <0|1>                     # Show boot prompt (0=no, 1=yes)

LABEL <identifier>               # Boot option identifier
  MENU LABEL <display-text>      # Text shown in menu
  KERNEL <kernel-path>           # Kernel file
  APPEND <kernel-args>           # Kernel arguments
  INITRD <initrd-path>           # Initial ramdisk
```

#### Full Example

```pxe
DEFAULT menu.c32
MENU TITLE Network Boot Environment
MENU COLOR border       30;40      #ffffffff #00000000
MENU COLOR title        1;36;40    #ffffffff #00000000
MENU COLOR sel          7;37;40    #ffffffff #ff000000
MENU COLOR hotsel       1;7;37;40  #ffffffff #ff000000

# Set timeout (50 = 5 seconds)
TIMEOUT 50
TOTALTIMEOUT 300
PROMPT 0

LABEL Linux
  MENU LABEL Ubuntu 22.04 Live Installation
  MENU INDENT 2
  KERNEL /kernels/ubuntu-vmlinuz
  APPEND initrd=/kernels/ubuntu-initrd.img boot=casper quiet

LABEL WindowsPE
  MENU LABEL Windows PE Environment
  MENU INDENT 2
  KERNEL /ipxe.efi

LABEL Memtest
  MENU LABEL Memtest86+ v5.01
  KERNEL /memtest
  TEXT HELP
  Memory test utility
  ENDTEXT

LABEL LocalBoot
  MENU LABEL Boot from Local Disk
  MENU INDENT 2
  LOCALBOOT 0
  TEXT HELP
  Boot from the first hard disk
  ENDTEXT
```

### Common Boot Parameters

#### Linux/Ubuntu
```
KERNEL /kernels/vmlinuz
APPEND initrd=/kernels/initrd.img \
  root=/iso/ubuntu.iso \
  boot=casper \
  ro quiet splash
```

#### Debian
```
KERNEL /kernels/linux
APPEND initrd=/kernels/initrd.gz \
  boot=live \
  config
```

#### CentOS/RHEL
```
KERNEL /kernels/vmlinuz
APPEND initrd=/kernels/initrd.img \
  inst.repo=http://192.168.1.1:8000/ \
  console=tty0 console=ttyS1,115200n8
```

#### Windows PE
```
KERNEL /ipxe.efi
APPEND sanboot --map /iso/winpe.iso --unhook
```

---

## DHCP Configuration

### File Location
`/opt/pxeboot/config/dnsmasq.conf`

### Edit Methods

#### Method 1: Web UI
- Go to "🔧 DHCP Config" tab
- Edit configuration
- Click "Save Configuration"
- DHCP restarts automatically

#### Method 2: Direct Edit
```bash
sudo nano /opt/pxeboot/config/dnsmasq.conf
sudo systemctl restart pxeboot-server
```

### Configuration Options

#### Basic DHCP
```conf
# Enable DHCP on this range
dhcp-range=192.168.1.100,192.168.1.254,255.255.255.0,12h

# Set router/gateway
dhcp-option=option:router,192.168.1.1

# Set DNS servers
dhcp-option=option:dns-server,8.8.8.8,8.8.4.4

# Set NTP servers
dhcp-option=option:ntp-server,pool.ntp.org
```

#### TFTP/PXE Configuration
```conf
# Enable TFTP server
enable-tftp

# TFTP root directory
tftp-root=/opt/pxeboot/tftp

# Secure TFTP (prevent uploading)
tftp-secure

# PXE boot file
dhcp-boot=pxelinux.0,,192.168.1.1

# Or for UEFI
dhcp-boot=tag:efi32,ipxe.efi,,192.168.1.1
dhcp-boot=tag:efi64,ipxe.efi,,192.168.1.1
```

#### Static DHCP Assignments
```conf
# Assign static IP to MAC address
dhcp-host=aa:bb:cc:dd:ee:ff,mycomputer,192.168.1.150,12h

# Multiple devices
dhcp-host=11:22:33:44:55:66,workstation1,192.168.1.151,12h
dhcp-host=77:88:99:aa:bb:cc,workstation2,192.168.1.152,12h
```

#### Logging
```conf
# Log all DHCP traffic
log-facility=/var/log/dnsmasq.log
log-dhcp

# Log queries
log-queries

# Log to syslog with facility LOCAL3
log-facility=LOCAL3
```

#### Performance Tuning
```conf
# Cache size
cache-size=2000

# Rapid DHCP commit (faster)
dhcp-rapid-commit

# Authoritative DHCP
dhcp-authoritative

# Max DHCP leases
dhcp-max-leases=100

# Lease time (12 hours)
dhcp-leasefile=/var/lib/misc/dnsmasq.leases
```

### Advanced DHCP Scenarios

#### Disable DHCP for Testing
```conf
# Comment out dhcp-range
# dhcp-range=192.168.1.100,192.168.1.254,255.255.255.0,12h

# Still serve TFTP and DNS
enable-tftp
tftp-root=/opt/pxeboot/tftp
```

#### Multiple Subnets
```conf
# Subnet 1
dhcp-range=tag:subnet1,192.168.1.100,192.168.1.254,255.255.255.0,12h
dhcp-option=tag:subnet1,option:router,192.168.1.1

# Subnet 2
dhcp-range=tag:subnet2,192.168.2.100,192.168.2.254,255.255.255.0,12h
dhcp-option=tag:subnet2,option:router,192.168.2.1
```

#### PXE with Boot Server Discovery
```conf
# Tell clients boot server location
dhcp-option=option:tftp-server,192.168.1.1
dhcp-option=option:bootfile-name,pxelinux.0
```

---

## Web Interface Guide

### Dashboard Tab

**Status Indicators:**
- **DHCP Server**: Running/Stopped
- **Server Uptime**: Time server has been running
- **Disk Usage**: Space used in data and tftp directories
- **Active Leases**: Number of connected PXE clients

**DHCP Leases Table:**
Shows connected clients with:
- IP Address
- MAC Address
- Hostname
- Lease Expiry Time

**Quick Actions:**
- ▶️ **Start DHCP**: Start the DHCP/TFTP server
- ⏹️ **Stop DHCP**: Stop all services
- 🔄 **Restart DHCP**: Restart services

### Images Tab

**Upload Section:**
- Drag and drop files
- Click to browse
- Progress bar shows upload status
- Supports files up to 10GB

**Image Lists:**
- **ISO Images**: `/opt/pxeboot/data/iso/`
- **WIM Files**: `/opt/pxeboot/data/wim/`
- **Kernel Images**: `/opt/pxeboot/data/kernels/`
- **Boot Loaders**: `/opt/pxeboot/tftp/`

**File Operations:**
- View file size
- View modification date
- Delete files with confirmation

### DHCP Config Tab

**Configuration Editor:**
- Full dnsmasq.conf file editor
- Syntax highlighting
- Save configuration
- Auto-restart dnsmasq

**Common Changes:**
```conf
# Change DHCP range
dhcp-range=10.0.0.100,10.0.0.254,255.255.255.0,12h

# Change server IP
dhcp-option=option:router,10.0.0.1

# Change DNS
dhcp-option=option:dns-server,1.1.1.1,8.8.8.8
```

### PXE Config Tab

**Boot Menu Editor:**
- Edit `/opt/pxeboot/tftp/pxelinux.cfg/default`
- Supports PXELINUX format
- Real-time validation
- Save and test

**Template Provided:**
Comes with working Ubuntu/Windows/Local boot examples

### Documentation Tab

**Built-in Help:**
- Directory structure explained
- How to add boot images
- Supported file types
- Network configuration
- Firewall rules
- Common tasks
- Troubleshooting guide

---

## API Reference

### Base URL
```
http://localhost:8080/api
```

### Status Endpoints

#### GET /api/status
Get system and server status

**Response:**
```json
{
  "running": true,
  "uptime": "2 days, 3 hours",
  "dhcpLeases": [
    {
      "expiry": "2024-01-15T10:30:00Z",
      "mac": "aa:bb:cc:dd:ee:ff",
      "ip": "192.168.1.101",
      "hostname": "ubuntu-pc"
    }
  ],
  "diskUsage": "5.2G",
  "timestamp": "2024-01-13T15:30:00Z"
}
```

#### GET /api/dhcp-leases
Get active DHCP leases

**Response:**
```json
[
  {
    "expiry": "2024-01-15T10:30:00Z",
    "mac": "aa:bb:cc:dd:ee:ff",
    "ip": "192.168.1.101",
    "hostname": "ubuntu-pc"
  }
]
```

#### GET /api/images
Get available boot images by type

**Response:**
```json
{
  "iso": [
    {
      "name": "ubuntu.iso",
      "size": 3214869504,
      "modified": "2024-01-13T15:20:00Z",
      "isDirectory": false
    }
  ],
  "wim": [],
  "kernels": [],
  "bootloaders": []
}
```

### Configuration Endpoints

#### GET /api/config/dhcp
Get DHCP configuration

**Response:**
```json
{
  "config": "# DHCP Configuration\ndhcp-range=..."
}
```

#### POST /api/config/dhcp
Update DHCP configuration

**Request:**
```json
{
  "config": "# Updated configuration\ndhcp-range=..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Configuration updated"
}
```

#### GET /api/config/pxe
Get PXE boot menu configuration

**Response:**
```json
{
  "config": "DEFAULT menu.c32\nMENU TITLE..."
}
```

#### POST /api/config/pxe
Update PXE configuration

**Request:**
```json
{
  "config": "DEFAULT menu.c32\nMENU TITLE..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "PXE configuration updated"
}
```

### File Management Endpoints

#### POST /api/upload
Upload a boot image file

**Request:**
```
Content-Type: multipart/form-data
file: <binary>
type: "images" | "iso" | "wim" | "kernels"
```

**Response:**
```json
{
  "success": true,
  "message": "File ubuntu.iso uploaded successfully",
  "file": {
    "name": "ubuntu.iso",
    "size": 3214869504,
    "path": "/opt/pxeboot/data/iso/ubuntu.iso",
    "type": "iso",
    "uploadedAt": "2024-01-13T15:30:00Z"
  }
}
```

#### DELETE /api/images/:type/:filename
Delete a boot image

**Request:**
```
DELETE /api/images/iso/ubuntu.iso
```

**Response:**
```json
{
  "success": true,
  "message": "File ubuntu.iso deleted"
}
```

### Service Control Endpoints

#### POST /api/services/start
Start a service

**Request:**
```json
{
  "service": "dnsmasq"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Service dnsmasq started"
}
```

#### POST /api/services/stop
Stop a service

**Request:**
```json
{
  "service": "dnsmasq"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Service dnsmasq stopped"
}
```

#### POST /api/services/restart
Restart a service

**Request:**
```json
{
  "service": "dnsmasq"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Service dnsmasq restarted"
}
```

### Error Responses

All errors follow this format:

```json
{
  "error": "Error message describing what went wrong"
}
```

HTTP Status Codes:
- `200` - Success
- `400` - Bad request
- `403` - Forbidden
- `404` - Not found
- `500` - Server error

---

## Troubleshooting

### Server Won't Start

**Error: "Port 8080 already in use"**

```bash
# Find what's using the port
sudo lsof -i :8080

# Use different port
PORT=8081 sudo npm start

# Or kill the process
sudo kill -9 <PID>
```

**Error: "dnsmasq failed to bind"**

```bash
# DHCP ports need root
sudo npm start

# Check if another dnsmasq is running
sudo pgrep -f dnsmasq
```

### DHCP Not Working

**Clients can't get IP addresses**

```bash
# 1. Check if dnsmasq is running
sudo pgrep -f dnsmasq
pgrep dnsmasq && echo "Running" || echo "Not running"

# 2. Check configuration
cat /opt/pxeboot/config/dnsmasq.conf

# 3. View dnsmasq logs
sudo tail -f /opt/pxeboot/logs/dnsmasq.log

# 4. Restart service
sudo systemctl restart pxeboot-server
```

**DHCP range not matching network**

```bash
# Check your network
ip addr show

# Example output: inet 192.168.100.50/24
# Your range should be 192.168.100.x

# Edit config
sudo nano /opt/pxeboot/config/dnsmasq.conf

# Change dhcp-range to match
dhcp-range=192.168.100.100,192.168.100.200,255.255.255.0,12h
dhcp-option=option:router,192.168.100.1

# Restart
sudo systemctl restart pxeboot-server
```

### PXE Boot Not Starting

**Bootloader files missing**

```bash
# Check TFTP files
ls -la /opt/pxeboot/tftp/

# Should have:
# - pxelinux.0
# - ipxe.efi
# - menu.c32
# - pxelinux.cfg/default

# Download if missing
cd /opt/pxeboot/tftp/
sudo curl -O https://mirrors.edge.kernel.org/syslinux/6.04/bios/core/pxelinux.0
sudo curl -O https://mirrors.edge.kernel.org/syslinux/6.04/bios/com32/menu/menu.c32
```

**PXE menu not showing**

```bash
# Check menu file
cat /opt/pxeboot/tftp/pxelinux.cfg/default

# Should contain:
# DEFAULT menu.c32
# MENU TITLE ...
# LABEL entries

# Fix permissions
sudo chmod -R 755 /opt/pxeboot/tftp/
sudo chmod -R 755 /opt/pxeboot/tftp/pxelinux.cfg/
```

**Client hangs at "Booting from network"**

```bash
# 1. Verify TFTP is working
sudo netstat -anu | grep :69

# 2. Test TFTP connection
tftp <server-ip>
get pxelinux.0
quit

# 3. Check boot file path in menu
cat /opt/pxeboot/tftp/pxelinux.cfg/default

# 4. Verify kernel files exist
ls -la /opt/pxeboot/data/kernels/
```

### Upload Issues

**File upload times out**

```bash
# For large files, use SCP instead
scp large-file.iso user@server:/opt/pxeboot/data/iso/

# Or rsync with progress
rsync -av --progress file.iso user@server:/opt/pxeboot/data/iso/
```

**"Permission denied" when uploading**

```bash
# Fix directory permissions
sudo chmod -R 777 /opt/pxeboot/data/
sudo chmod -R 777 /opt/pxeboot/tftp/

# Or set proper ownership
sudo chown -R $(whoami):$(whoami) /opt/pxeboot/
```

### Performance Issues

**Server running slowly**

```bash
# Check CPU and memory
top -b -n 1 | head -n 15

# Check disk space
df -h /opt/pxeboot/

# Check for large log files
du -sh /opt/pxeboot/logs/*
ls -lh /opt/pxeboot/logs/

# Clear old logs if needed
sudo truncate -s 0 /opt/pxeboot/logs/dnsmasq.log
```

**Many DHCP leases not expiring**

```bash
# View leases file
sudo cat /var/lib/misc/dnsmasq.leases

# Clear old leases (after stopping service)
sudo systemctl stop pxeboot-server
sudo rm /var/lib/misc/dnsmasq.leases
sudo systemctl start pxeboot-server
```

### Configuration Issues

**After editing config, changes don't apply**

```bash
# Configuration changes require restart
sudo systemctl restart pxeboot-server

# Or via web UI: Dashboard → Restart DHCP button
```

**Can't edit config files**

```bash
# Check permissions
ls -la /opt/pxeboot/config/

# Fix if needed
sudo chmod 644 /opt/pxeboot/config/dnsmasq.conf
sudo chmod 755 /opt/pxeboot/config/
```

### Network Issues

**Server accessible from self but not from network**

```bash
# Check if firewall is blocking
sudo ufw status

# If enabled, allow ports
sudo ufw allow 8080/tcp
sudo ufw allow 67/udp
sudo ufw allow 68/udp
sudo ufw allow 69/udp

# Or disable temporarily for testing
sudo ufw disable
```

**Clients can't reach server**

```bash
# Check server IP
ip addr show

# From client, test connectivity
ping <server-ip>

# Test if ports are open
nc -z <server-ip> 8080  # Web UI
nc -zu <server-ip> 67   # DHCP
nc -zu <server-ip> 69   # TFTP
```

### Log Analysis

**Check all logs**

```bash
# dnsmasq log
sudo tail -f /opt/pxeboot/logs/dnsmasq.log

# Node.js/systemd log
sudo journalctl -u pxeboot-server -f

# System log
sudo tail -f /var/log/syslog

# Kernel messages
sudo dmesg -w
```

**Interpret common errors**

```
"Address already in use" → Port conflict
"Permission denied" → Need sudo
"File not found" → Path error, check directories
"Connection refused" → Service not running
"Timeout" → Network or TFTP issue
```

---

## Maintenance

### Backup Configuration

```bash
# Backup all configs
sudo tar -czf pxeboot-config-$(date +%Y%m%d).tar.gz \
  /opt/pxeboot/config/ \
  /opt/pxeboot/tftp/pxelinux.cfg/

# Backup to external location
sudo cp pxeboot-config-*.tar.gz /backup/location/
```

### Update Boot Files

```bash
# Download newer pxelinux
cd /opt/pxeboot/tftp/
sudo wget -O pxelinux.0.new https://mirrors.edge.kernel.org/syslinux/6.04/bios/core/pxelinux.0
sudo mv pxelinux.0 pxelinux.0.old
sudo mv pxelinux.0.new pxelinux.0
```

### Monitor Services

```bash
# Check running processes
ps aux | grep -E 'dnsmasq|node'

# Monitor resource usage
watch -n 2 'ps aux | grep -E "dnsmasq|node" | grep -v grep'

# Check open ports
sudo netstat -tulpn | grep LISTEN
```

---

**For additional help, check the web UI Documentation tab!**
