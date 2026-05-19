# PXE Boot Server - Project Overview

## 📁 Project Structure

```
/home/edve/PxeBoot/
├── README.md                     # Main documentation
├── QUICKSTART.md                 # Quick start guide (30 seconds)
├── COMPLETE_GUIDE.md             # In-depth complete guide
├── package.json                  # Node.js dependencies
├── .env.template                 # Environment configuration template
├── .gitignore                    # Git ignore rules
│
├── scripts/
│   ├── install.sh               # Automated installation script
│   └── startup.sh               # Quick start script
│
├── config/
│   └── dnsmasq.conf.template    # DHCP configuration template
│
├── server/
│   └── index.js                 # Node.js backend (Express)
│
└── public/
    ├── index.html               # Web UI (HTML)
    ├── css/
    │   └── style.css            # Web UI styling
    └── js/
        └── app.js               # Web UI logic (JavaScript)
```

## 🚀 Quick Start

### 1. Installation (5 minutes)
```bash
cd /home/edve/PxeBoot
sudo bash scripts/install.sh
```

### 2. Start Server (30 seconds)
```bash
sudo bash scripts/startup.sh
```

### 3. Open Web UI
```
http://localhost:8080
```

## 📋 What Gets Created

After installation, you'll have:

```
/opt/pxeboot/
├── tftp/                        # Boot files
│   ├── pxelinux.0              # BIOS bootloader
│   ├── ipxe.efi                # UEFI bootloader
│   ├── menu.c32                # PXE menu system
│   └── pxelinux.cfg/
│       └── default             # Boot menu config
│
├── data/                        # Your images
│   ├── iso/                    # ISO files
│   ├── wim/                    # Windows WIM files
│   ├── images/                 # Disk images (VHD/IMG)
│   └── kernels/                # Kernel files
│
├── config/
│   └── dnsmasq.conf           # DHCP configuration
│
└── logs/
    └── dnsmasq.log            # DHCP logs
```

## 🎯 Features

### Dashboard
- System status monitoring
- DHCP lease tracking
- Service controls (Start/Stop/Restart)
- Real-time information

### Images Management
- Upload ISO, WIM, VHD, VHDX, IMG files
- View available boot images
- Delete images
- Drag & drop interface

### DHCP Configuration
- Edit network settings
- Configure DHCP range
- Set DNS/router options
- Live restart capability

### PXE Boot Menu
- Create custom boot menu
- Add/edit boot entries
- Support multiple architectures (BIOS/UEFI)
- Real-time configuration

### Documentation
- Built-in help guide
- Common tasks
- Troubleshooting
- Configuration examples

## 📝 Files Overview

### Server Files

#### `server/index.js` (Main Backend)
- Express.js REST API
- DHCP/TFTP service management
- File upload handling
- Configuration management
- Status monitoring

**Key Endpoints:**
- `/api/status` - Server status
- `/api/images` - List boot images
- `/api/upload` - Upload files
- `/api/config/dhcp` - DHCP config
- `/api/config/pxe` - PXE menu config
- `/api/services/*` - Service control

### Web Interface Files

#### `public/index.html` (Frontend)
- Main HTML structure
- Dashboard tab
- Images management
- Configuration editors
- Documentation

#### `public/css/style.css` (Styling)
- Dark theme
- Responsive design
- Tables and cards
- Upload area
- Buttons and forms

#### `public/js/app.js` (Frontend Logic)
- Tab navigation
- API calls
- File uploads
- Real-time updates
- Notifications

### Configuration Files

#### `config/dnsmasq.conf.template`
- DHCP server configuration
- TFTP settings
- PXE boot options
- Multi-architecture support

#### `package.json`
- Node.js dependencies
- npm scripts
- Project metadata

### Scripts

#### `scripts/install.sh`
- Installs dependencies
- Creates directory structure
- Downloads boot files
- Sets up systemd service
- Configures firewall

#### `scripts/startup.sh`
- Starts DHCP/TFTP
- Starts Node.js server
- Validates configuration
- Handles graceful shutdown

### Documentation

#### `README.md`
- Full feature documentation
- Installation methods
- Configuration guide
- Troubleshooting
- API reference

#### `QUICKSTART.md`
- 30-second setup
- First steps guide
- Common commands
- Examples

#### `COMPLETE_GUIDE.md`
- Detailed architecture
- File types & locations
- Advanced configuration
- API reference
- Comprehensive troubleshooting

## 🔧 Technology Stack

- **Backend**: Node.js + Express.js
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript
- **DHCP/TFTP**: dnsmasq (open source)
- **OS**: Linux (Ubuntu/Debian recommended)
- **Package Manager**: npm

## 📦 Dependencies

### Runtime
- `express` - Web framework
- `body-parser` - Request parsing
- `cors` - Cross-origin support
- `multer` - File uploads
- `fs-extra` - File system utilities
- `axios` - HTTP client
- `dotenv` - Environment configuration

### Development
- `nodemon` - Auto-reload

## 🌐 Network Architecture

```
Client (PXE Boot)
    ↓ (Network Boot)
    ↓ (Port 67/68 DHCP)
    ↓ (Port 69 TFTP)
    ↓
PXE Boot Server
├─ DHCP Server (dnsmasq)
│  ├─ Assigns IPs (192.168.1.100-254)
│  └─ Provides boot file info
├─ TFTP Server (dnsmasq)
│  ├─ Serves pxelinux.0
│  ├─ Serves boot menu
│  └─ Serves kernel files
└─ Web Management (Node.js)
   ├─ Port 8080
   └─ Upload/Configure
```

## 🔐 Security Considerations

- Runs with root privileges (required for DHCP/TFTP)
- Firewall integration (UFW)
- File validation on upload
- Path traversal protection
- Input sanitization

**Production Recommendations:**
- Run behind reverse proxy (nginx)
- Enable HTTPS/SSL
- Restrict network access
- Regular backups
- Monitor logs

## 🚀 Workflow

### Adding a Boot Image

1. **Download ISO/WIM/IMG**
   ```bash
   wget ubuntu-22.04.iso
   ```

2. **Access Web UI**
   - Open http://localhost:8080
   - Go to Images tab

3. **Upload**
   - Drag file or browse
   - File moves to /opt/pxeboot/data/

4. **Configure PXE Menu**
   - Go to PXE Config tab
   - Add boot entry
   - Reference your file

5. **Boot Client**
   - Client boots from network
   - Receives IP from DHCP
   - Downloads boot files via TFTP
   - Displays menu
   - Selects option
   - Boots image

## 📊 Resource Usage

### Disk Space
- Installation: ~500MB
- Per ISO: 1-5GB typical
- Per WIM: 3-8GB typical

### Memory
- Base system: ~100MB
- Per connected client: ~1-5MB
- Typical usage: 150-300MB

### Network
- DHCP: Minimal traffic
- TFTP: Peak during boot (~50-100 Mbps)
- Web UI: Minimal traffic

## 🔄 Service Management

### Using systemd
```bash
# Start service
sudo systemctl start pxeboot-server

# Check status
sudo systemctl status pxeboot-server

# Enable on boot
sudo systemctl enable pxeboot-server

# View logs
sudo journalctl -u pxeboot-server -f
```

### Using startup script
```bash
# Start all services
sudo bash scripts/startup.sh

# Stop with Ctrl+C
# Services shut down gracefully
```

## 🛠️ Customization

### Change Port
```bash
PORT=9000 sudo npm start
# or edit systemd service
```

### Change Network Interface
```bash
# Edit DHCP config
sudo nano /opt/pxeboot/config/dnsmasq.conf
# Change interface binding
interface=eth1
```

### Add More Boot Options
```bash
# Edit PXE menu
sudo nano /opt/pxeboot/tftp/pxelinux.cfg/default
# Add new LABEL entries
```

### Change DHCP Range
```bash
# Edit DHCP config
# Change dhcp-range line
dhcp-range=10.0.0.100,10.0.0.200,255.255.255.0,12h
```

## 📚 Documentation Structure

1. **README.md** - Start here for overview and features
2. **QUICKSTART.md** - Quick setup and first steps
3. **COMPLETE_GUIDE.md** - Detailed reference
4. **Web UI** - Built-in documentation tab

## 🐛 Troubleshooting Quick Links

### Common Issues
- Port 8080 in use → Use different PORT
- DHCP not working → Check dnsmasq logs
- PXE boot hangs → Verify TFTP files
- Files won't upload → Check permissions

**See COMPLETE_GUIDE.md for detailed troubleshooting**

## 🔄 Typical Workflow

```
1. Install system
   ↓
2. Start server
   ↓
3. Access web UI
   ↓
4. Upload boot images
   ↓
5. Configure PXE menu
   ↓
6. Boot client machines
   ↓
7. Select from menu
   ↓
8. Boot OS/tool
```

## 📞 Support Resources

- **Documentation**: See README.md and COMPLETE_GUIDE.md
- **Web UI Help**: Documentation tab in browser
- **Logs**: `/opt/pxeboot/logs/dnsmasq.log`
- **Systemd**: `journalctl -u pxeboot-server`

## 📝 License

MIT License

---

**Ready to boot? Start with: `sudo bash scripts/install.sh`**
