// PXE Boot Server - Frontend Application

const API_BASE = '/api';
let currentTab = 'dashboard';

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    loadDashboard();
    setInterval(loadDashboard, 5000); // Refresh every 5 seconds
});

// Tab Navigation
function initializeEventListeners() {
    // Tab navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            switchTab(tab);
        });
    });

    // Refresh button
    document.getElementById('refresh-btn').addEventListener('click', () => {
        loadDashboard();
        showNotification('Refreshing...', 'info');
    });

    // Upload area
    const uploadArea = document.getElementById('upload-area');
    uploadArea.addEventListener('click', () => document.getElementById('file-input').click());
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = 'var(--color-primary)';
    });
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.borderColor = 'var(--color-border)';
    });
    uploadArea.addEventListener('drop', handleFileDrop);

    document.getElementById('file-input').addEventListener('change', (e) => {
        if (e.target.files.length) {
            uploadFile(e.target.files[0]);
        }
    });

    // DHCP Controls
    document.getElementById('start-dhcp').addEventListener('click', () => startService('dnsmasq'));
    document.getElementById('stop-dhcp').addEventListener('click', () => stopService('dnsmasq'));
    document.getElementById('restart-dhcp').addEventListener('click', () => restartService('dnsmasq'));

    // Configuration saves
    document.getElementById('save-dhcp-config').addEventListener('click', saveDHCPConfig);
    document.getElementById('reload-dhcp-config').addEventListener('click', loadDHCPConfig);
    document.getElementById('save-pxe-config').addEventListener('click', savePXEConfig);
    document.getElementById('reload-pxe-config').addEventListener('click', loadPXEConfig);
}

function switchTab(tab) {
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Update content
    document.querySelectorAll('.tab-content').forEach(section => section.classList.remove('active'));
    document.getElementById(tab).classList.add('active');

    currentTab = tab;

    // Load tab-specific data
    if (tab === 'images') {
        loadImages();
    } else if (tab === 'dhcp') {
        loadDHCPConfig();
    } else if (tab === 'pxe') {
        loadPXEConfig();
    }
}

// Dashboard Functions
async function loadDashboard() {
    try {
        const response = await fetch(`${API_BASE}/status`);
        const data = await response.json();

        // Update status indicator
        const statusInd = document.getElementById('status-indicator');
        const statusText = document.getElementById('status-text');
        if (data.running) {
            statusInd.classList.remove('offline');
            statusInd.classList.add('online');
            statusText.textContent = 'Online';
        } else {
            statusInd.classList.remove('online');
            statusInd.classList.add('offline');
            statusText.textContent = 'Offline';
        }

        // Update status values
        document.getElementById('dhcp-status').textContent = data.running ? '✓ Running' : '✗ Stopped';
        document.getElementById('server-uptime').textContent = data.uptime;
        document.getElementById('disk-usage').textContent = data.diskUsage;
        document.getElementById('active-leases').textContent = data.dhcpLeases.length;

        // Load DHCP leases
        loadDHCPLeases();
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

async function loadDHCPLeases() {
    try {
        const response = await fetch(`${API_BASE}/dhcp-leases`);
        const leases = await response.json();

        const tbody = document.getElementById('leases-tbody');
        if (leases.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4">No active leases</td></tr>';
            return;
        }

        tbody.innerHTML = leases.map(lease => `
            <tr>
                <td>${lease.ip}</td>
                <td><code>${lease.mac}</code></td>
                <td>${lease.hostname}</td>
                <td>${new Date(lease.expiry).toLocaleString()}</td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading DHCP leases:', error);
    }
}

// Images Functions
async function loadImages() {
    try {
        const response = await fetch(`${API_BASE}/images`);
        const data = await response.json();

        displayImageList('iso-list', data.iso);
        displayImageList('wim-list', data.wim);
        displayImageList('kernels-list', data.kernels);
        displayImageList('bootloaders-list', data.bootloaders);
    } catch (error) {
        console.error('Error loading images:', error);
    }
}

function displayImageList(elementId, files) {
    const container = document.getElementById(elementId);

    if (files.length === 0) {
        container.innerHTML = '<p class="empty-state">No files uploaded yet</p>';
        return;
    }

    container.innerHTML = files.map(file => `
        <div class="file-item">
            <div class="file-info">
                <div class="file-name">${file.name}</div>
                <div class="file-size">${formatFileSize(file.size)} • Modified: ${new Date(file.modified).toLocaleDateString()}</div>
            </div>
            <div class="file-actions">
                <button class="btn btn-small btn-danger" onclick="deleteFile('${elementId.replace('-list', '')}', '${file.name}')">🗑️ Delete</button>
            </div>
        </div>
    `).join('');
}

function handleFileDrop(e) {
    e.preventDefault();
    const uploadArea = document.getElementById('upload-area');
    uploadArea.style.borderColor = 'var(--color-border)';

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        uploadFile(files[0]);
    }
}

async function uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', 'images');

    const progressContainer = document.getElementById('upload-progress');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');

    progressContainer.style.display = 'block';

    try {
        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percent = Math.round((e.loaded / e.total) * 100);
                progressFill.style.width = percent + '%';
                progressText.textContent = percent + '%';
            }
        });

        xhr.addEventListener('load', () => {
            if (xhr.status === 200) {
                const response = JSON.parse(xhr.responseText);
                showNotification(`File ${file.name} uploaded successfully`, 'success');
                loadImages();
                progressContainer.style.display = 'none';
            } else {
                showNotification('Upload failed', 'error');
            }
        });

        xhr.addEventListener('error', () => {
            showNotification('Upload error', 'error');
            progressContainer.style.display = 'none';
        });

        xhr.open('POST', `${API_BASE}/upload`);
        xhr.send(formData);
    } catch (error) {
        console.error('Error uploading file:', error);
        showNotification('Upload error', 'error');
        progressContainer.style.display = 'none';
    }
}

async function deleteFile(type, filename) {
    if (!confirm(`Are you sure you want to delete ${filename}?`)) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/images/${type}/${filename}`, {
            method: 'DELETE'
        });

        const data = await response.json();
        if (response.ok) {
            showNotification(`File ${filename} deleted`, 'success');
            loadImages();
        } else {
            showNotification(data.error || 'Error deleting file', 'error');
        }
    } catch (error) {
        console.error('Error deleting file:', error);
        showNotification('Error deleting file', 'error');
    }
}

// Configuration Functions
async function loadDHCPConfig() {
    try {
        const response = await fetch(`${API_BASE}/config/dhcp`);
        const data = await response.json();
        document.getElementById('dhcp-config').value = data.config;
    } catch (error) {
        console.error('Error loading DHCP config:', error);
        showNotification('Error loading DHCP config', 'error');
    }
}

async function saveDHCPConfig() {
    const config = document.getElementById('dhcp-config').value;

    try {
        const response = await fetch(`${API_BASE}/config/dhcp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ config })
        });

        const data = await response.json();
        if (response.ok) {
            showNotification('DHCP configuration saved', 'success');
        } else {
            showNotification(data.error || 'Error saving config', 'error');
        }
    } catch (error) {
        console.error('Error saving DHCP config:', error);
        showNotification('Error saving DHCP config', 'error');
    }
}

async function loadPXEConfig() {
    try {
        const response = await fetch(`${API_BASE}/config/pxe`);
        const data = await response.json();
        document.getElementById('pxe-config').value = data.config || getDefaultPXEConfig();
    } catch (error) {
        console.error('Error loading PXE config:', error);
        showNotification('Error loading PXE config', 'error');
    }
}

async function savePXEConfig() {
    const config = document.getElementById('pxe-config').value;

    try {
        const response = await fetch(`${API_BASE}/config/pxe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ config })
        });

        const data = await response.json();
        if (response.ok) {
            showNotification('PXE configuration saved', 'success');
        } else {
            showNotification(data.error || 'Error saving config', 'error');
        }
    } catch (error) {
        console.error('Error saving PXE config:', error);
        showNotification('Error saving PXE config', 'error');
    }
}

function getDefaultPXEConfig() {
    return `DEFAULT menu.c32
MENU TITLE PXE Boot Menu
TIMEOUT 50
PROMPT 0

LABEL Linux Live
  MENU LABEL Linux Live Installation
  KERNEL /kernels/vmlinuz
  APPEND initrd=/kernels/initrd.img boot=casper

LABEL Windows PE
  MENU LABEL Windows PE
  KERNEL /ipxe.efi

LABEL Local Boot
  MENU LABEL Boot from Local Disk
  LOCALBOOT 0`;
}

// Service Control Functions
async function startService(service) {
    try {
        const response = await fetch(`${API_BASE}/services/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ service })
        });

        const data = await response.json();
        if (response.ok) {
            showNotification(`${service} started`, 'success');
            loadDashboard();
        } else {
            showNotification(data.error || 'Error starting service', 'error');
        }
    } catch (error) {
        console.error('Error starting service:', error);
        showNotification('Error starting service', 'error');
    }
}

async function stopService(service) {
    try {
        const response = await fetch(`${API_BASE}/services/stop`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ service })
        });

        const data = await response.json();
        if (response.ok) {
            showNotification(`${service} stopped`, 'success');
            loadDashboard();
        } else {
            showNotification(data.error || 'Error stopping service', 'error');
        }
    } catch (error) {
        console.error('Error stopping service:', error);
        showNotification('Error stopping service', 'error');
    }
}

async function restartService(service) {
    try {
        const response = await fetch(`${API_BASE}/services/restart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ service })
        });

        const data = await response.json();
        if (response.ok) {
            showNotification(`${service} restarted`, 'success');
            loadDashboard();
        } else {
            showNotification(data.error || 'Error restarting service', 'error');
        }
    } catch (error) {
        console.error('Error restarting service:', error);
        showNotification('Error restarting service', 'error');
    }
}

// Utility Functions
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function showNotification(message, type = 'info') {
    console.log(`[${type.toUpperCase()}] ${message}`);
    // Could be enhanced with a toast notification library
}
