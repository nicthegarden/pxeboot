#!/bin/bash

# PXE Boot Server - Installation & Setup Script
# This script sets up a self-contained PXE boot server with DHCP and web management interface

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PXE_ROOT="/opt/pxeboot"
DATA_ROOT="${PXE_ROOT}/data"
TFTP_ROOT="${PXE_ROOT}/tftp"
CONFIG_DIR="${PXE_ROOT}/config"
LOG_DIR="${PXE_ROOT}/logs"
SERVICE_USER="pxeboot"

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   PXE Boot Server - Installation      ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Check if running as root
if [[ $EUID -ne 0 ]]; then
    echo -e "${RED}✗ This script must be run as root${NC}"
    echo "Usage: sudo bash scripts/install.sh"
    exit 1
fi

echo -e "${YELLOW}Step 1: Checking system requirements...${NC}"

# Check for required commands
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo -e "${RED}✗ $1 is not installed${NC}"
        return 1
    fi
    echo -e "${GREEN}✓ $1 is installed${NC}"
}

check_command "node" || { echo -e "${YELLOW}Installing Node.js...${NC}"; apt-get update && apt-get install -y nodejs npm; }
check_command "dnsmasq" || { echo -e "${YELLOW}Installing dnsmasq...${NC}"; apt-get update && apt-get install -y dnsmasq; }
check_command "curl" || { apt-get update && apt-get install -y curl; }
check_command "systemctl" || { echo -e "${RED}✗ systemd is required${NC}"; exit 1; }

echo ""
echo -e "${YELLOW}Step 2: Creating directory structure...${NC}"

# Create directories
mkdir -p "${TFTP_ROOT}"
mkdir -p "${DATA_ROOT}/iso"
mkdir -p "${DATA_ROOT}/wim"
mkdir -p "${DATA_ROOT}/images"
mkdir -p "${DATA_ROOT}/kernels"
mkdir -p "${CONFIG_DIR}"
mkdir -p "${LOG_DIR}"

echo -e "${GREEN}✓ Directories created${NC}"

echo ""
echo -e "${YELLOW}Step 3: Setting up permissions...${NC}"

# Create service user if it doesn't exist
if ! id "$SERVICE_USER" &>/dev/null; then
    useradd -r -s /bin/bash "$SERVICE_USER"
    echo -e "${GREEN}✓ Service user created: $SERVICE_USER${NC}"
fi

# Set permissions
chown -R "${SERVICE_USER}:${SERVICE_USER}" "${PXE_ROOT}"
chmod -R 755 "${PXE_ROOT}"
chmod -R 775 "${DATA_ROOT}" "${TFTP_ROOT}" "${LOG_DIR}"

echo -e "${GREEN}✓ Permissions set${NC}"

echo ""
echo -e "${YELLOW}Step 4: Installing Node.js dependencies...${NC}"

cd "$(dirname "$0")/.."
npm install

echo -e "${GREEN}✓ Node.js dependencies installed${NC}"

echo ""
echo -e "${YELLOW}Step 5: Setting up default configurations...${NC}"

# Copy and customize dnsmasq configuration
if [ ! -f "${CONFIG_DIR}/dnsmasq.conf" ]; then
    cp config/dnsmasq.conf.template "${CONFIG_DIR}/dnsmasq.conf"
    echo -e "${GREEN}✓ dnsmasq configuration created${NC}"
else
    echo -e "${YELLOW}⚠ dnsmasq.conf already exists, skipping${NC}"
fi

echo ""
echo -e "${YELLOW}Step 6: Downloading required boot files...${NC}"

# Create function to download bootloaders
download_bootloaders() {
    cd "${TFTP_ROOT}"
    
    echo "  Downloading pxelinux.0..."
    if ! curl -s -o pxelinux.0 https://mirrors.edge.kernel.org/syslinux/6.04/bios/core/pxelinux.0; then
        echo -e "${YELLOW}  ⚠ Could not download pxelinux.0 (offline or network issue)${NC}"
        echo "    You can manually add it to ${TFTP_ROOT}/"
    else
        echo -e "${GREEN}  ✓ pxelinux.0 downloaded${NC}"
    fi

    echo "  Downloading menu.c32..."
    if ! curl -s -o menu.c32 https://mirrors.edge.kernel.org/syslinux/6.04/bios/com32/menu/menu.c32; then
        echo -e "${YELLOW}  ⚠ Could not download menu.c32${NC}"
    else
        echo -e "${GREEN}  ✓ menu.c32 downloaded${NC}"
    fi

    mkdir -p pxelinux.cfg
    chmod 755 pxelinux.cfg
}

download_bootloaders || echo -e "${YELLOW}⚠ Could not download all boot files${NC}"

echo ""
echo -e "${YELLOW}Step 7: Creating systemd service...${NC}"

# Create systemd service file
cat > /etc/systemd/system/pxeboot-server.service << EOF
[Unit]
Description=PXE Boot Server with Management UI
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=${PXE_ROOT}
ExecStart=/usr/bin/node ${PXE_ROOT}/server/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
Environment="NODE_ENV=production"
Environment="TFTP_ROOT=${TFTP_ROOT}"
Environment="DATA_ROOT=${DATA_ROOT}"
Environment="CONFIG_DIR=${CONFIG_DIR}"
Environment="PORT=8080"

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
echo -e "${GREEN}✓ Systemd service created${NC}"

echo ""
echo -e "${YELLOW}Step 8: Configuring firewall (if ufw is enabled)...${NC}"

# Configure firewall
if command -v ufw &> /dev/null; then
    if ufw status | grep -q "Status: active"; then
        ufw allow 67/udp  # DHCP
        ufw allow 68/udp  # DHCP
        ufw allow 69/udp  # TFTP
        ufw allow 8080/tcp # Web UI
        echo -e "${GREEN}✓ Firewall rules added${NC}"
    fi
else
    echo -e "${YELLOW}⚠ ufw not found, skipping firewall setup${NC}"
fi

echo ""
echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     Installation Complete!            ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}PXE Boot Server is ready!${NC}"
echo ""
echo "📁 Directory Structure:"
echo "  TFTP Root:   ${TFTP_ROOT}"
echo "  Data Root:   ${DATA_ROOT}"
echo "  Config Dir:  ${CONFIG_DIR}"
echo "  Logs Dir:    ${LOG_DIR}"
echo ""
echo "🚀 To start the server:"
echo "  Option 1: systemctl start pxeboot-server"
echo "  Option 2: sudo npm start (from project root)"
echo ""
echo "🌐 Access the web UI:"
echo "  http://localhost:8080"
echo ""
echo "📝 Next Steps:"
echo "  1. Edit DHCP configuration: ${CONFIG_DIR}/dnsmasq.conf"
echo "  2. Upload boot images via the web UI"
echo "  3. Configure PXE boot menu"
echo "  4. Start the server"
echo ""
