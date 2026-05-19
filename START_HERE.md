# PXE Boot Server - Getting Started Index

Welcome! You now have a complete, production-ready PXE boot server. Here's your navigation guide:

## 📚 Documentation (Read in this order)

### 1. **QUICKSTART.md** ⚡ (Start here - 5 min)
   Quick setup in 3 steps
   - What you get
   - Installation
   - First use
   - Basic commands

### 2. **README.md** 📖 (10 min)
   Complete feature documentation
   - Full installation methods
   - Configuration guide
   - API reference
   - Troubleshooting basics

### 3. **COMPLETE_GUIDE.md** 🔍 (Reference)
   Comprehensive deep dive
   - System architecture
   - File types & locations
   - Advanced configuration
   - Detailed troubleshooting
   - API reference

### 4. **PROJECT_OVERVIEW.md** 🏗️
   Project structure & workflow
   - File breakdown
   - Technology stack
   - Workflow steps
   - Customization options

## 🚀 Installation Steps

```bash
# Step 1: Install everything (5 min)
cd /home/edve/PxeBoot
sudo bash scripts/install.sh

# Step 2: Start services
sudo bash scripts/startup.sh

# Step 3: Open browser
http://localhost:8080
```

## 📁 Project Structure

```
/home/edve/PxeBoot/
├── server/              # Backend code
├── public/              # Web interface
├── config/              # Configuration templates
├── scripts/             # Installation & startup
└── docs/                # This documentation
```

## 🎯 Common Tasks

### Upload a Boot Image
1. Open http://localhost:8080
2. Go to "Images" tab
3. Drag & drop your ISO/WIM file
4. Done!

### Change Network Settings
1. Go to "DHCP Config" tab
2. Edit dhcp-range line
3. Click "Save Configuration"
4. Service auto-restarts

### Create Boot Menu Entry
1. Go to "PXE Config" tab
2. Add new LABEL section
3. Set KERNEL and APPEND
4. Click "Save Configuration"

### Monitor Connected Clients
1. Dashboard tab shows live DHCP leases
2. View IP, MAC, hostname, expiry

## 🔧 Service Management

```bash
# Start service
sudo systemctl start pxeboot-server

# Stop service
sudo systemctl stop pxeboot-server

# Restart service
sudo systemctl restart pxeboot-server

# Check status
sudo systemctl status pxeboot-server

# View logs
sudo journalctl -u pxeboot-server -f
```

## 📊 Web Interface Tabs

- **Dashboard**: System status & DHCP leases
- **Images**: Upload & manage boot files
- **DHCP Config**: Network settings
- **PXE Config**: Boot menu setup
- **Documentation**: Built-in help

## 🌐 Access Points

- **Web UI**: http://localhost:8080
- **DHCP**: Port 67/68 (UDP)
- **TFTP**: Port 69 (UDP)
- **API**: /api/* endpoints

## 💾 Data Locations

After installation, your data goes to:

```
/opt/pxeboot/
├── tftp/               # Boot files
├── data/iso/           # ISO images
├── data/wim/           # Windows WIM files
├── data/images/        # Disk images
├── data/kernels/       # Kernel files
└── logs/               # Server logs
```

## 🆘 Troubleshooting

### Server won't start
- Check if port 8080 is free: `sudo lsof -i :8080`
- Make sure you're using `sudo`
- Check logs: `sudo journalctl -u pxeboot-server`

### DHCP not working
- Verify dnsmasq is running: `sudo pgrep -f dnsmasq`
- Check config: `cat /opt/pxeboot/config/dnsmasq.conf`
- Restart: `sudo systemctl restart pxeboot-server`

### PXE boot hangs
- Verify TFTP files: `ls /opt/pxeboot/tftp/`
- Fix permissions: `sudo chmod -R 755 /opt/pxeboot/tftp/`

**See COMPLETE_GUIDE.md for comprehensive troubleshooting**

## 📞 Support Resources

- **Docs**: README.md, QUICKSTART.md, COMPLETE_GUIDE.md
- **Web UI Help**: Documentation tab
- **Logs**: `/opt/pxeboot/logs/dnsmasq.log`
- **Systemd**: `journalctl -u pxeboot-server -f`

## 🎓 Learning Path

1. **Beginner**: Read QUICKSTART.md, install, access web UI
2. **Intermediate**: Upload ISO, configure DHCP, create boot menu
3. **Advanced**: Edit configs, use API, customize boot options

## ✨ What's Included

✓ DHCP Server (dnsmasq)
✓ TFTP Boot Server
✓ Web Management UI
✓ REST API
✓ Professional UI styling
✓ Real-time monitoring
✓ Automated installation
✓ Comprehensive documentation
✓ Systemd integration
✓ Firewall support

## 🔐 Security

- Runs with root (required for DHCP/TFTP)
- Firewall auto-configured
- Input validation on uploads
- Path traversal protected
- For production: use reverse proxy with HTTPS

---

**Next Step:** Read QUICKSTART.md to get started in 5 minutes!
