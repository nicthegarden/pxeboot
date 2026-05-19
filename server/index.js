const express = require('express');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');
const cors = require('cors');
const bodyParser = require('body-parser');
const { spawn, exec } = require('child_process');
const { execSync } = require('child_process');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8080;
const TFTP_ROOT = process.env.TFTP_ROOT || '/opt/pxeboot/tftp';
const DATA_ROOT = process.env.DATA_ROOT || '/opt/pxeboot/data';
const CONFIG_DIR = process.env.CONFIG_DIR || '/opt/pxeboot/config';

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(DATA_ROOT, req.body.type || 'images');
    fs.ensureDirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 * 1024 } // 10GB limit
});

// Initialize directories
function initializeDirectories() {
  const dirs = [
    TFTP_ROOT,
    path.join(DATA_ROOT, 'iso'),
    path.join(DATA_ROOT, 'wim'),
    path.join(DATA_ROOT, 'images'),
    path.join(DATA_ROOT, 'kernels'),
    CONFIG_DIR,
    '/var/log/pxeboot'
  ];

  dirs.forEach(dir => {
    fs.ensureDirSync(dir);
  });
}

// Check if running as root
function checkRoot() {
  if (process.getuid && process.getuid() !== 0) {
    console.warn('⚠️  Warning: PXE server should be run as root for DHCP and TFTP to work properly');
  }
}

// API Routes

// 1. Dashboard - Get system status
app.get('/api/status', (req, res) => {
  try {
    const status = {
      running: isDnsmasqRunning(),
      uptime: getServerUptime(),
      dhcpLeases: getDHCPLeases(),
      diskUsage: calculateDiskUsage(),
      timestamp: new Date().toISOString()
    };
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get list of available boot images
app.get('/api/images', (req, res) => {
  try {
    const images = {
      iso: getFilesInDir(path.join(DATA_ROOT, 'iso')),
      wim: getFilesInDir(path.join(DATA_ROOT, 'wim')),
      kernels: getFilesInDir(path.join(DATA_ROOT, 'kernels')),
      bootloaders: getFilesInDir(TFTP_ROOT)
    };
    res.json(images);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Upload file
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileInfo = {
      name: req.file.filename,
      size: req.file.size,
      path: req.file.path,
      type: req.body.type || 'images',
      uploadedAt: new Date().toISOString()
    };

    res.json({ 
      success: true, 
      message: `File ${req.file.filename} uploaded successfully`,
      file: fileInfo
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Delete file
app.delete('/api/images/:type/:filename', (req, res) => {
  try {
    const { type, filename } = req.params;
    const filePath = path.join(DATA_ROOT, type, filename);

    // Security check - prevent path traversal
    if (!path.resolve(filePath).startsWith(path.resolve(DATA_ROOT))) {
      return res.status(403).json({ error: 'Access denied' });
    }

    fs.removeSync(filePath);
    res.json({ success: true, message: `File ${filename} deleted` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Get DHCP configuration
app.get('/api/config/dhcp', (req, res) => {
  try {
    const configPath = path.join(CONFIG_DIR, 'dnsmasq.conf');
    const config = fs.readFileSync(configPath, 'utf8');
    res.json({ config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Update DHCP configuration
app.post('/api/config/dhcp', (req, res) => {
  try {
    const { config } = req.body;
    const configPath = path.join(CONFIG_DIR, 'dnsmasq.conf');
    
    fs.writeFileSync(configPath, config, 'utf8');
    
    // Restart dnsmasq if running
    if (isDnsmasqRunning()) {
      restartDnsmasq();
    }

    res.json({ success: true, message: 'Configuration updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Get PXE boot configuration (pxelinux.cfg)
app.get('/api/config/pxe', (req, res) => {
  try {
    const pxeConfigPath = path.join(TFTP_ROOT, 'pxelinux.cfg', 'default');
    let config = '';
    
    if (fs.existsSync(pxeConfigPath)) {
      config = fs.readFileSync(pxeConfigPath, 'utf8');
    }
    
    res.json({ config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 8. Update PXE boot configuration
app.post('/api/config/pxe', (req, res) => {
  try {
    const { config } = req.body;
    const pxeConfigDir = path.join(TFTP_ROOT, 'pxelinux.cfg');
    const pxeConfigPath = path.join(pxeConfigDir, 'default');
    
    fs.ensureDirSync(pxeConfigDir);
    fs.writeFileSync(pxeConfigPath, config, 'utf8');

    res.json({ success: true, message: 'PXE configuration updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 9. Get DHCP leases
app.get('/api/dhcp-leases', (req, res) => {
  try {
    const leases = getDHCPLeases();
    res.json(leases);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 10. Start/Stop services
app.post('/api/services/:action', (req, res) => {
  try {
    const { action } = req.params;
    const { service } = req.body;

    if (action === 'start' && service === 'dnsmasq') {
      startDnsmasq();
    } else if (action === 'stop' && service === 'dnsmasq') {
      stopDnsmasq();
    } else if (action === 'restart' && service === 'dnsmasq') {
      restartDnsmasq();
    }

    res.json({ success: true, message: `Service ${service} ${action}ed` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper Functions

function isDnsmasqRunning() {
  try {
    execSync('pgrep -f dnsmasq > /dev/null', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

function startDnsmasq() {
  const configPath = path.join(CONFIG_DIR, 'dnsmasq.conf');
  execSync(`dnsmasq -C ${configPath}`, { stdio: 'inherit' });
}

function stopDnsmasq() {
  try {
    execSync('killall dnsmasq', { stdio: 'inherit' });
  } catch (e) {
    console.log('dnsmasq not running');
  }
}

function restartDnsmasq() {
  stopDnsmasq();
  setTimeout(() => startDnsmasq(), 1000);
}

function getDHCPLeases() {
  try {
    const leasesFile = '/var/lib/misc/dnsmasq.leases';
    if (!fs.existsSync(leasesFile)) return [];
    
    const content = fs.readFileSync(leasesFile, 'utf8');
    return content.split('\n')
      .filter(line => line.trim())
      .map(line => {
        const parts = line.split(' ');
        return {
          expiry: new Date(parseInt(parts[0]) * 1000),
          mac: parts[1],
          ip: parts[2],
          hostname: parts[3] || 'unknown'
        };
      });
  } catch {
    return [];
  }
}

function getServerUptime() {
  try {
    const uptime = execSync('uptime -p', { encoding: 'utf8' });
    return uptime.trim();
  } catch {
    return 'unknown';
  }
}

function getFilesInDir(dir) {
  try {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).map(file => {
      const filePath = path.join(dir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: stats.isDirectory()
      };
    });
  } catch {
    return [];
  }
}

function calculateDiskUsage() {
  try {
    const result = execSync(`du -sh ${DATA_ROOT} ${TFTP_ROOT}`, { encoding: 'utf8' });
    return result.trim();
  } catch {
    return 'unknown';
  }
}

// Static files - serve the web UI
app.use(express.static(path.join(__dirname, '../public')));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
function start() {
  checkRoot();
  initializeDirectories();
  
  app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║     PXE Boot Server - Management UI    ║
╚════════════════════════════════════════╝

✓ Server running on http://localhost:${PORT}
✓ TFTP root: ${TFTP_ROOT}
✓ Data root: ${DATA_ROOT}
✓ Config dir: ${CONFIG_DIR}

Open http://localhost:${PORT} in your browser to manage the PXE server.
    `);
  });
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  process.exit(0);
});

start();

module.exports = app;
