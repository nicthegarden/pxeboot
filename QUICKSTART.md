# PXE Boot Server - Quick Start Guide

## 30-Second Setup

```bash
# 1. Navigate to project directory
cd /home/edve/PxeBoot

# 2. Install everything (requires sudo password)
sudo bash scripts/install.sh

# 3. Start the server
sudo bash scripts/startup.sh

# 4. Open web browser
open http://localhost:8080
```

## What You Get

✓ **DHCP Server** - Assigns IPs to PXE clients (192.168.1.100-254)
✓ **TFTP Server** - Serves boot files  
✓ **Web Interface** - Manage everything via port 8080
✓ **Boot Menu** - Easily add ISO, WIM, IMG files

## First Steps

### 1. Access Web Interface
Open http://localhost:8080 in your browser

### 2. Check Dashboard
- Verify DHCP server is running
- Check active leases

### 3. Upload Boot Image
- Go to "Images" tab
- Drag and drop an ISO/WIM file
- Or click to browse

### 4. Configure Boot Menu
- Go to "PXE Config" tab  
- Add your boot options
- Example:
  ```
  LABEL Ubuntu Live
    MENU LABEL Ubuntu 22.04
    KERNEL /kernels/vmlinuz
    APPEND initrd=/kernels/initrd.img boot=casper
  ```

### 5. Start Booting!
- Connect client to network
- Boot from network (PXE)
- Select boot option from menu

## File Storage Locations

When you upload files via web UI, they go to:

```
ISO files       → /opt/pxeboot/data/iso/
WIM files       → /opt/pxeboot/data/wim/
Disk images     → /opt/pxeboot/data/images/
Kernel files    → /opt/pxeboot/data/kernels/
Boot files      → /opt/pxeboot/tftp/
```

You can also upload directly via SSH:

```bash
scp ubuntu.iso user@server:/opt/pxeboot/data/iso/
```

## Common Commands

```bash
# Start server
sudo bash scripts/startup.sh

# Check if running
sudo systemctl status pxeboot-server

# View DHCP leases
cat /var/lib/misc/dnsmasq.leases

# View logs
sudo tail -f /opt/pxeboot/logs/dnsmasq.log

# Stop server
sudo systemctl stop pxeboot-server

# Restart services
sudo systemctl restart pxeboot-server
```

## Network Configuration

### Check Your Network Setup

The server uses these defaults:
- **DHCP Range**: 192.168.1.100 - 192.168.1.254
- **Server IP**: 192.168.1.1 (change in config)
- **DNS**: 8.8.8.8 (change in config)

### Change Network Settings

1. Open Web UI → DHCP Config
2. Edit the `dhcp-range` line:
   ```
   dhcp-range=10.0.0.100,10.0.0.254,255.255.255.0,12h
   ```
3. Change router IP:
   ```
   dhcp-option=option:router,10.0.0.1
   ```
4. Save and restart DHCP from Dashboard

## Example: Ubuntu Live Boot

### Step 1: Download Ubuntu ISO
```bash
wget https://releases.ubuntu.com/22.04/ubuntu-22.04.1-live-server-amd64.iso
```

### Step 2: Upload via Web UI
- Go to http://localhost:8080
- Images tab
- Drop the ISO file
- Wait for upload

### Step 3: Configure Boot Menu
- Go to PXE Config tab
- Add entry:
```
LABEL Ubuntu Live
  MENU LABEL Ubuntu 22.04 Live Install
  KERNEL ipxe.efi
  APPEND root=/iso/ubuntu-22.04.1-live-server-amd64.iso
```

### Step 4: Boot Client
- Connect machine to network
- Press F12 or Del during boot for Network/PXE
- Select "Ubuntu Live" from menu
- Follow installation

## Example: Windows PE

### Step 1: Get Windows PE ISO
- Download from Microsoft or create custom

### Step 2: Upload
- Via web UI → Images tab
- Or SSH to `/opt/pxeboot/data/iso/`

### Step 3: Configure PXE
```
LABEL Windows PE
  MENU LABEL Windows PE Environment
  KERNEL ipxe.efi
  APPEND root=/iso/winpe.iso
```

### Step 4: Boot and Use
- Client boots Windows PE
- Use for troubleshooting, imaging, etc.

## Firewall (if using UFW)

```bash
# Allow DHCP
sudo ufw allow 67/udp 68/udp

# Allow TFTP
sudo ufw allow 69/udp

# Allow Web UI
sudo ufw allow 8080/tcp

# Check status
sudo ufw status
```

## Troubleshooting

**Q: Server won't start**
- Check if port 8080 is in use: `sudo lsof -i :8080`
- Check logs: `sudo tail -f /opt/pxeboot/logs/dnsmasq.log`
- Make sure you're running with sudo

**Q: DHCP not working**
- Verify dnsmasq is running: `sudo pgrep -f dnsmasq`
- Check configuration: `cat /opt/pxeboot/config/dnsmasq.conf`
- Restart: `sudo systemctl restart pxeboot-server`

**Q: PXE boot hangs**
- Ensure boot files in TFTP: `ls /opt/pxeboot/tftp/`
- Check permissions: `chmod -R 755 /opt/pxeboot/tftp/`
- Verify PXE config: `cat /opt/pxeboot/tftp/pxelinux.cfg/default`

**Q: Client can't find server**
- Check network interface: `ip link show`
- Verify IP is reachable: `ping <server-ip>`
- Check firewall: `sudo ufw status`

## Next Steps

1. **Add more boot images** - Use web UI to upload
2. **Customize menu** - Edit PXE config
3. **Monitor usage** - Check DHCP leases
4. **Enable HTTPS** - Set up reverse proxy
5. **Backup config** - Copy `/opt/pxeboot/config/`

## Need Help?

- Check web UI → Documentation tab
- Read README.md for full docs
- View logs: `sudo journalctl -u pxeboot-server -f`
- Check /opt/pxeboot/logs/ directory

## Key Directories

```
/opt/pxeboot/               # Main server directory
├── tftp/                  # Boot files (pxelinux, ipxe, etc.)
├── data/                  # Your ISO/WIM/IMG files
├── config/                # Configuration files
└── logs/                  # Server logs
```

## Service Management

```bash
# Start on boot
sudo systemctl enable pxeboot-server

# Start now
sudo systemctl start pxeboot-server

# Stop
sudo systemctl stop pxeboot-server

# Restart
sudo systemctl restart pxeboot-server

# View status
sudo systemctl status pxeboot-server

# View logs
sudo journalctl -u pxeboot-server -f
```

---

**Happy PXE Booting!** 🚀
