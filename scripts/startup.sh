#!/bin/bash

# PXE Boot Server - Quick Start Script
# Starts all services and the management interface

set -e

# Configuration
PXE_ROOT="/opt/pxeboot"
CONFIG_DIR="${PXE_ROOT}/config"
TFTP_ROOT="${PXE_ROOT}/tftp"
PORT=${PORT:-8080}
NETWORK_INTERFACE=${NETWORK_INTERFACE:-eth0}
LISTEN_IP=${LISTEN_IP:-0.0.0.0}

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     PXE Boot Server - Startup         ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Check if running as root
if [[ $EUID -ne 0 ]]; then
    echo -e "${RED}✗ This script must be run as root${NC}"
    echo "  PXE server requires root for DHCP and TFTP"
    exit 1
fi

# Check if directories exist
if [ ! -d "${PXE_ROOT}" ]; then
    echo -e "${RED}✗ PXE root directory not found: ${PXE_ROOT}${NC}"
    echo "  Please run: sudo bash scripts/install.sh"
    exit 1
fi

# Check for existing dnsmasq processes
if pgrep -f "dnsmasq" > /dev/null; then
    echo -e "${YELLOW}⚠ dnsmasq is already running${NC}"
    read -p "  Kill existing dnsmasq process? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        killall dnsmasq || true
        sleep 1
    fi
fi

echo -e "${YELLOW}Step 1: Validating configuration...${NC}"

# Validate DHCP config exists
if [ ! -f "${CONFIG_DIR}/dnsmasq.conf" ]; then
    echo -e "${RED}✗ dnsmasq configuration not found${NC}"
    echo "  Creating default configuration..."
    cp "$(dirname "$0")/../config/dnsmasq.conf.template" "${CONFIG_DIR}/dnsmasq.conf"
fi
echo -e "${GREEN}✓ Configuration validated${NC}"

echo ""
echo -e "${YELLOW}Step 2: Checking network interface...${NC}"

# Check if network interface exists
if ! ip link show "${NETWORK_INTERFACE}" > /dev/null 2>&1; then
    echo -e "${YELLOW}⚠ Interface ${NETWORK_INTERFACE} not found${NC}"
    echo "  Available interfaces:"
    ip link show | grep -E "^[0-9]+:" | awk '{print "    " $2}'
    echo ""
    read -p "  Enter network interface name (e.g., eth0, enp0s3): " NETWORK_INTERFACE
fi

INTERFACE_IP=$(ip addr show "${NETWORK_INTERFACE}" | grep "inet " | awk '{print $2}' | cut -d/ -f1)
if [ -z "$INTERFACE_IP" ]; then
    echo -e "${RED}✗ Could not determine IP for interface ${NETWORK_INTERFACE}${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Network interface: ${NETWORK_INTERFACE} (${INTERFACE_IP})${NC}"

echo ""
echo -e "${YELLOW}Step 3: Setting up TFTP directory...${NC}"

# Ensure TFTP directory has proper permissions
chmod -R 755 "${TFTP_ROOT}"
touch "${TFTP_ROOT}/.tftp_ready" || true
echo -e "${GREEN}✓ TFTP directory ready${NC}"

echo ""
echo -e "${YELLOW}Step 4: Starting dnsmasq...${NC}"

# Start dnsmasq with the configuration
if dnsmasq -C "${CONFIG_DIR}/dnsmasq.conf" -d > "${PXE_ROOT}/logs/dnsmasq.log" 2>&1 &
then
    DNSMASQ_PID=$!
    sleep 2
    
    if ps -p $DNSMASQ_PID > /dev/null; then
        echo -e "${GREEN}✓ dnsmasq started (PID: $DNSMASQ_PID)${NC}"
    else
        echo -e "${RED}✗ dnsmasq failed to start${NC}"
        cat "${PXE_ROOT}/logs/dnsmasq.log"
        exit 1
    fi
else
    echo -e "${RED}✗ Failed to start dnsmasq${NC}"
    exit 1
fi

echo ""
echo -e "${YELLOW}Step 5: Starting web management server...${NC}"

# Change to project root and start Node.js server
PROJECT_ROOT="$(dirname "$0")/.."
cd "${PROJECT_ROOT}"

# Export environment variables
export TFTP_ROOT
export PORT
export NODE_ENV=production

# Start the Node.js server
npm start &
SERVER_PID=$!
sleep 3

if ps -p $SERVER_PID > /dev/null; then
    echo -e "${GREEN}✓ Web server started (PID: $SERVER_PID)${NC}"
else
    echo -e "${RED}✗ Web server failed to start${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     PXE Boot Server Running!          ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

echo -e "${GREEN}Services Status:${NC}"
echo "  DHCP Server (dnsmasq): ✓ Running"
echo "  Web UI Server:         ✓ Running"
echo ""

echo -e "${GREEN}Configuration:${NC}"
echo "  Network Interface:     ${NETWORK_INTERFACE}"
echo "  Server IP:             ${INTERFACE_IP}"
echo "  TFTP Root:             ${TFTP_ROOT}"
echo "  Config Directory:      ${CONFIG_DIR}"
echo ""

echo -e "${GREEN}Access the server:${NC}"
echo "  Web UI:    http://${INTERFACE_IP}:${PORT}"
echo "  DHCP:      ${INTERFACE_IP}:67 (UDP)"
echo "  TFTP:      ${INTERFACE_IP}:69 (UDP)"
echo ""

echo -e "${YELLOW}Logs:${NC}"
echo "  dnsmasq:   ${PXE_ROOT}/logs/dnsmasq.log"
echo "  Node.js:   Check console output above"
echo ""

echo -e "${YELLOW}To stop the server, press Ctrl+C${NC}"
echo ""

# Trap signals for graceful shutdown
trap_handler() {
    echo ""
    echo -e "${YELLOW}Shutting down...${NC}"
    
    # Kill dnsmasq
    if ps -p $DNSMASQ_PID > /dev/null 2>&1; then
        kill $DNSMASQ_PID 2>/dev/null || true
        echo -e "${GREEN}✓ dnsmasq stopped${NC}"
    fi
    
    # Kill Node.js server
    if ps -p $SERVER_PID > /dev/null 2>&1; then
        kill $SERVER_PID 2>/dev/null || true
        echo -e "${GREEN}✓ Web server stopped${NC}"
    fi
    
    echo -e "${GREEN}PXE Boot Server stopped${NC}"
    exit 0
}

trap trap_handler SIGINT SIGTERM

# Keep the script running
wait
