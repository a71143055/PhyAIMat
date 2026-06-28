// ==========================================
// PWA Service Worker Registration
// ==========================================
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then((reg) => {
      console.log('Service Worker registered successfully with scope:', reg.scope);
    })
    .catch((err) => {
      console.error('Service Worker registration failed:', err);
    });
}

// PWA Install Prompt handling
let deferredPrompt;
const installPwaBtn = document.getElementById('install-pwa-btn');

window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent Chrome 67 and earlier from automatically showing the prompt
  e.preventDefault();
  // Stash the event so it can be triggered later.
  deferredPrompt = e;
  // Update UI to notify the user they can install the PWA
  installPwaBtn.style.display = 'flex';
  addLogcatLog('INFO', 'System', 'Desktop installation package is ready. "Install Desktop App" button activated.');
});

installPwaBtn.onclick = () => {
  if (!deferredPrompt) return;
  // Show the prompt
  deferredPrompt.prompt();
  // Wait for the user to respond to the prompt
  deferredPrompt.userChoice.then((choiceResult) => {
    if (choiceResult.outcome === 'accepted') {
      addLogcatLog('INFO', 'System', 'User accepted desktop app installation prompt.');
    } else {
      addLogcatLog('WARN', 'System', 'User dismissed desktop app installation prompt.');
    }
    deferredPrompt = null;
    installPwaBtn.style.display = 'none';
  });
};

window.addEventListener('appinstalled', (e) => {
  addLogcatLog('INFO', 'System', 'PhyAIMat application installed on local desktop successfully.');
  installPwaBtn.style.display = 'none';
});

// ==========================================
// Document Selectors & UI Elements
// ==========================================
const leftToolWindow = document.getElementById('left-tool-window');
const rightToolWindow = document.getElementById('right-tool-window');

// Tool Stripe Buttons
const btnToolProject = document.getElementById('btn-tool-project');
const btnToolMaterial = document.getElementById('btn-tool-material');
const btnToolAgent = document.getElementById('btn-tool-agent');
const btnToolIsaac = document.getElementById('btn-tool-isaac');

// Tool Tab Contents
const tabContentProject = document.getElementById('tab-content-project');
const tabContentMaterial = document.getElementById('tab-content-material');
const tabContentAgent = document.getElementById('tab-content-agent');
const tabContentIsaacConfig = document.getElementById('tab-content-isaac-config');

// Toolbar Elements
const runConfigSelector = document.getElementById('run-config-selector');
const deviceSelector = document.getElementById('device-selector');
const runBtn = document.getElementById('run-btn');
const debugBtn = document.getElementById('debug-btn');
const gradleSyncBtn = document.getElementById('gradle-sync-btn');

// File Editor
const fileTreeRoot = document.getElementById('file-tree-root');
const editorTabFile = document.getElementById('editor-tab-file');
const codeBox = document.getElementById('code-box');
const lineNumbers = document.getElementById('line-numbers');

// Material Inputs
const sliderGplcAlign = document.getElementById('slider-gplc-align');
const sliderGplcElastic = document.getElementById('slider-gplc-elastic');
const sliderCntDensity = document.getElementById('slider-cnt-density');
const sliderCntTension = document.getElementById('slider-cnt-tension');

const valGplcAlign = document.getElementById('val-gplc-align');
const valGplcElastic = document.getElementById('val-gplc-elastic');
const valCntDensity = document.getElementById('val-cnt-density');
const valCntTension = document.getElementById('val-cnt-tension');

const meshLow = document.getElementById('mesh-low');
const meshMed = document.getElementById('mesh-med');
const meshHigh = document.getElementById('mesh-high');

// 3D Canvas
const canvas = document.getElementById('design-canvas');
const ctx = canvas.getContext('2d');
const printBtn = document.getElementById('btn-3d-print');
const printProgress = document.getElementById('print-progress');

// Canvas Overlay Toggles
const viewCnt = document.getElementById('view-cnt');
const viewGplc = document.getElementById('view-gplc');
const viewMatrix = document.getElementById('view-matrix');
const viewAutoRotate = document.getElementById('view-auto-rotate');

// Chat UI
const chatUserTextInput = document.getElementById('chat-user-input');
const chatSendBtn = document.getElementById('chat-send-btn');
const chatMessagesContainer = document.getElementById('chat-messages-container');
const suggestionPills = document.querySelectorAll('.suggestion-pill');

// Bottom Console Tabbing & Filters
const terminalScreen = document.getElementById('terminal-screen');
const tabBtnLogcat = document.getElementById('tab-btn-logcat');
const tabBtnBuild = document.getElementById('tab-btn-build');
const tabBtnTerminal = document.getElementById('tab-btn-terminal');
const logcatFilterControls = document.getElementById('logcat-filter-controls');
const logcatLevelSelect = document.getElementById('logcat-level-select');
const logcatSearchBar = document.getElementById('logcat-search-bar');
const clearConsoleBtn = document.getElementById('clear-console-btn');

// GitHub Auth & GHA
const githubAuthBtn = document.getElementById('github-auth-btn');
const githubAuthText = document.getElementById('github-auth-text');
const githubModal = document.getElementById('github-modal');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalLoginBtn = document.getElementById('modal-login-btn');
const ghaRunner = document.getElementById('gha-runner');

// ==========================================
// Application State
// ==========================================
let activeFile = 'MainController.py';
let currentDevice = 'robot-arm';
let isGithubLoggedIn = false;
let currentBottomTab = 'logcat';
let autoRotateEnabled = true;
let isPrinting = false;
let printProgressValue = 0;
let activeMeshDetail = 'Medium';

// Overlay visibility flags
let showCNT = true;
let showGPLC = true;
let showMatrix = true;

// ==========================================
// Mock File Contents
// ==========================================
const filesContent = {
  'MainController.py': `import isaac_sim
import physical_ai_matrix as pam

# Initialize CNT skeletal structure & GPLC actuator
chassis = pam.CNTChassis(density={cnt_density}, tension={cnt_tension})
actuator = pam.GPLCMuscle(alignment={gplc_align}, modulus={gplc_elastic})

# Attach components in Matrix environment
robot = pam.RobotMatrix(chassis, actuator)
robot.build_3d_model()

# Start Isaac Sim engine simulation
isaac_sim.connect(port=30000)
isaac_sim.run(robot, duration=1000)`,

  'MuscleActuator.gplc': `# Graphene Polymer Liquid Crystal (GPLC) Structural Matrix configuration
[ActuatorSpecs]
AlignmentMode = Radial
ResponseTime = 12ms
VoltageThreshold = 5.4V
ThermalExpansion = Negligible
GPLCAlignment = {gplc_align_val}
ElasticModulus = {gplc_elastic_val} GPa`,

  'CarbonChassis.cnt': `# Carbon Nano Tube (CNT) Framework Definition
# Structured mesh skeletal coordinates for 3D Printing
CNTDensity = {cnt_density_val}
CNTTension = {cnt_tension_val} MPa
MatrixSymmetric = True
StructuralNodes = [
  Node01: [0.0, 0.0, 0.0],
  Node02: [0.5, 1.2, -0.3],
  Node03: [-0.5, 1.2, -0.3],
  Node04: [0.0, 2.8, 0.5]
]`,

  'IsaacBridge.py': `import socket
import json

def send_matrix_telemetry(robot_state):
    payload = json.dumps(robot_state)
    # Port 30000 bridge connection to NVIDIA Isaac Sim
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.connect(("localhost", 30000))
        sock.sendall(payload.encode('utf-8'))
        print("[ISAAC BRIDGE] Telemetry sent successfully.")
    except Exception as e:
        print(f"[ISAAC BRIDGE] Connection failed: {e}")
    finally:
        sock.close()`,

  'physics_settings.json': `{
  "gravity": [0.0, 0.0, -9.81],
  "collision_mesh": "Matrix_GPLC_CNT_hybrid",
  "step_size": 0.016,
  "solver_iterations": 50,
  "materials": {
    "gplc_friction": 0.45,
    "cnt_stiffness": 10000.0
  }
}`,

  'AndroidManifest.xml': `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.guyoung.phyaimat">
    
    <!-- Physical AI Interface Access Permissions -->
    <uses-permission android:name="android.permission.ACCESS_CNT_SKELETON" />
    <uses-permission android:name="android.permission.CONTROL_GPLC_FIBER" />
    <uses-permission android:name="android.permission.ISAAC_SIM_BRIDGE_LINK" />
    
    <application
        android:label="PhyAIMat Controller"
        android:theme="@style/Theme.PhysicalAI">
        <!-- Target design configurations -->
        <meta-data android:name="matrix_mesh_detail" android:value="Medium" />
    </application>
</manifest>`,

  'build.gradle': `plugins {
    id 'com.android.application'
    id 'org.phyaimat.compiler' version '1.2.0'
}

android {
    compileSdk 35
    
    defaultConfig {
        applicationId "com.guyoung.phyaimat"
        minSdk 33
        targetSdk 35
        versionCode 1
        versionName "1.0"
    }
}

dependencies {
    implementation 'org.phyaimat:gplc-actuator:3.4.1'
    implementation 'org.phyaimat:cnt-skeletal-mesh:2.0.4'
    testImplementation 'junit:junit:4.13.2'
}`,

  'settings.gradle': `pluginManagement {
    repositories {
        gradlePluginPortal()
        google()
        mavenCentral()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "PhyAIMat"
include ':app'`
};

// ==========================================
// Logcat Severity & Logs Storage
// ==========================================
const logSeverityOrder = {
  'VERBOSE': 0,
  'DEBUG': 1,
  'INFO': 2,
  'WARN': 3,
  'ERROR': 4,
  'ASSERT': 5
};

const consoleLogs = {
  logcat: [
    { time: '19:35:01.042', pid: '20844', level: 'INFO', tag: 'System', text: 'PhyAIMat environment layout synced with Android Studio configs.' },
    { time: '19:35:01.218', pid: '20844', level: 'DEBUG', tag: 'NativeGPLC', text: 'Initializing graphene polymer liquid crystal physics threads...' },
    { time: '19:35:01.554', pid: '20844', level: 'INFO', tag: 'NativeCNT', text: 'CNT mesh loader: parsed settings from app/build.gradle successfully.' },
    { time: '19:35:01.782', pid: '20844', level: 'WARN', tag: 'IsaacSim', text: 'Simulation sub-step solver iteration frequency (PGS) is low. Recommend GPU Rigidbody.' },
    { time: '19:35:02.100', pid: '20844', level: 'INFO', tag: 'Bridge', text: 'Omniverse Kit link connected on port 30000.' }
  ],
  build: [
    { text: 'Starting Gradle Daemon...' },
    { text: 'Gradle Daemon started in 920 ms.' },
    { text: '> Configure project :app' },
    { text: '> Task :app:preBuild UP-TO-DATE' },
    { text: '> Task :app:compileGPLCMaterial' },
    { text: '   [GPLC Compiler] Alignment validation check passed.' },
    { text: '> Task :app:compileCNTSkeleton' },
    { text: '   [CNT Compiler] Tension structural graph computed: 120 nodes.' },
    { text: '> Task :app:assembleDebug' },
    { text: 'BUILD SUCCESSFUL in 3s' }
  ],
  terminal: [
    { type: 'command', text: 'gradlew assembleDebug' },
    { type: 'info', text: 'Building PhyAIMat project on Android Studio specifications...' },
    { type: 'success', text: 'Executable compiled and loaded in localhost emulator.' }
  ]
};

function addLogcatLog(level, tag, text) {
  const now = new Date();
  const time = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
  const pid = String(Math.floor(10000 + Math.random() * 20000));
  
  consoleLogs.logcat.push({ time, pid, level, tag, text });
  if (consoleLogs.logcat.length > 100) consoleLogs.logcat.shift();
  
  if (currentBottomTab === 'logcat') {
    renderConsole();
  }
}

// ==========================================
// Collapsible Tool Stripes Navigation
// ==========================================

function handleStripeToggle(clickedBtn, tabName, side) {
  const stripe = clickedBtn.closest('.tool-stripe');
  const win = stripe.nextElementSibling || stripe.previousElementSibling;
  
  // Find all buttons in the same stripe
  const btns = stripe.querySelectorAll('.stripe-btn');
  const tabs = win.querySelectorAll('.tool-tab-content');
  const clickedTab = win.querySelector(`#tab-content-${tabName}`);
  
  if (clickedBtn.classList.contains('active')) {
    // If already active, collapse sidebar
    clickedBtn.classList.remove('active');
    win.classList.add('collapsed');
  } else {
    // Expand sidebar, toggle buttons and tabs
    btns.forEach(b => b.classList.remove('active'));
    tabs.forEach(t => t.classList.remove('active'));
    
    clickedBtn.classList.add('active');
    win.classList.remove('collapsed');
    clickedTab.classList.add('active');
  }
  
  // Resize visualizer canvas when layout changes
  setTimeout(resizeCanvas, 300);
}

btnToolProject.onclick = () => handleStripeToggle(btnToolProject, 'project', 'left');
btnToolMaterial.onclick = () => handleStripeToggle(btnToolMaterial, 'material', 'left');
btnToolAgent.onclick = () => handleStripeToggle(btnToolAgent, 'agent', 'right');
btnToolIsaac.onclick = () => handleStripeToggle(btnToolIsaac, 'isaac-config', 'right');

// Folder expand/collapse triggers
function setupFolderToggles() {
  const folders = document.querySelectorAll('.tree-folder-header');
  folders.forEach(folder => {
    folder.onclick = (e) => {
      e.stopPropagation();
      const parent = folder.parentElement;
      const contents = parent.querySelector('.tree-folder-contents');
      const arrow = folder.querySelector('.folder-arrow');
      
      if (parent.classList.contains('open')) {
        parent.classList.remove('open');
        contents.style.display = 'none';
        arrow.className = 'fa-solid fa-chevron-right folder-arrow';
      } else {
        parent.classList.add('open');
        contents.style.display = 'block';
        arrow.className = 'fa-solid fa-chevron-down folder-arrow';
      }
    };
  });
}

// ==========================================
// Code Editor Content Management
// ==========================================

function updateEditorContent() {
  let content = filesContent[activeFile] || "";
  
  // Format variables dynamically based on sliders
  if (activeFile === 'MainController.py') {
    content = content
      .replace('{cnt_density}', (sliderCntDensity.value / 100).toFixed(2))
      .replace('{cnt_tension}', sliderCntTension.value)
      .replace('{gplc_align}', (sliderGplcAlign.value / 100).toFixed(2))
      .replace('{gplc_elastic}', (sliderGplcElastic.value / 10).toFixed(1));
  } else if (activeFile === 'MuscleActuator.gplc') {
    content = content
      .replace('{gplc_align_val}', (sliderGplcAlign.value / 100).toFixed(2))
      .replace('{gplc_elastic_val}', (sliderGplcElastic.value / 10).toFixed(1));
  } else if (activeFile === 'CarbonChassis.cnt') {
    content = content
      .replace('{cnt_density_val}', (sliderCntDensity.value / 100).toFixed(2))
      .replace('{cnt_tension_val}', sliderCntTension.value);
  }

  const highlighted = syntaxHighlight(content, activeFile);
  codeBox.innerHTML = highlighted;

  const lines = content.split('\n').length;
  lineNumbers.innerHTML = Array.from({ length: lines }, (_, i) => `<div>${i + 1}</div>`).join('');
}

function syntaxHighlight(code, filename) {
  let escaped = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  if (filename.endsWith('.py')) {
    escaped = escaped
      .replace(/\b(import|from|as|class|def|return|if|else|elif|for|in|while|try|except|finally|print)\b/g, '<span class="keyword">$1</span>')
      .replace(/\b(self|True|False|None)\b/g, '<span class="builtin">$1</span>')
      .replace(/(\".*?\")/g, '<span class="string">$1</span>')
      .replace(/(\b\d+(\.\d+)?\b)/g, '<span class="number">$1</span>')
      .replace(/(#.*?)$/gm, '<span class="comment">$1</span>')
      .replace(/\b([a-zA-Z_]\w*)(?=\()/g, '<span class="function">$1</span>');
  } else if (filename.endsWith('.gplc') || filename.endsWith('.cnt') || filename.endsWith('.gradle')) {
    escaped = escaped
      .replace(/(\[.*?\])/g, '<span class="class">$1</span>')
      .replace(/(#.*?)$/gm, '<span class="comment">$1</span>')
      .replace(/(\b\d+(\.\d+)?\b)/g, '<span class="number">$1</span>')
      .replace(/(\".*?\")/g, '<span class="string">$1</span>')
      .replace(/\b(plugins|android|defaultConfig|dependencies|compileSdk|applicationId|minSdk|targetSdk|versionCode|versionName|buildTypes|release|minifyEnabled|proguardFiles|implementation|testImplementation|include|pluginManagement|repositories|dependencyResolutionManagement|repositoriesMode|rootProject|AlignmentMode|ResponseTime|VoltageThreshold|ThermalExpansion|GPLCAlignment|ElasticModulus|CNTDensity|CNTTension|MatrixSymmetric|StructuralNodes)\b/g, '<span class="keyword">$1</span>');
  } else if (filename.endsWith('.xml') || filename.endsWith('.json')) {
    escaped = escaped
      .replace(/(&lt;!--.*?--&gt;)/g, '<span class="comment">$1</span>')
      .replace(/(&lt;\/?\w+)/g, '<span class="keyword">$1</span>')
      .replace(/(\w+)(?=\s*=)/g, '<span class="class">$1</span>')
      .replace(/(\".*?\")/g, '<span class="string">$1</span>')
      .replace(/(\b\d+(\.\d+)?\b)/g, '<span class="number">$1</span>');
  }
  return escaped;
}

function setupFileTreeListeners() {
  const items = fileTreeRoot.querySelectorAll('.tree-item');
  items.forEach(item => {
    item.onclick = (e) => {
      if (e.target.closest('.delete-file-btn')) return;
      
      items.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      activeFile = item.getAttribute('data-file');
      editorTabFile.innerText = activeFile;
      updateEditorContent();
    };
  });

  const deleteBtns = fileTreeRoot.querySelectorAll('.delete-file-btn');
  deleteBtns.forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const targetFile = btn.getAttribute('data-target');
      if (confirm(`Are you sure you want to delete ${targetFile}?`)) {
        btn.closest('.tree-item').remove();
        addLogcatLog('WARN', 'System', `File deleted: ${targetFile}`);
        if (activeFile === targetFile) {
          const remaining = fileTreeRoot.querySelector('.tree-item');
          if (remaining) remaining.click();
        }
      }
    };
  });
}

// File creation
document.getElementById('new-file-btn').onclick = () => {
  const name = prompt('새 파일명을 입력하세요 (예: test.py, build.gradle):');
  if (name) {
    let iconClass = 'file-py fa-brands fa-python';
    if (name.endsWith('.gplc')) iconClass = 'file-gplc fa-solid fa-atom';
    else if (name.endsWith('.cnt')) iconClass = 'file-cnt fa-solid fa-circle-nodes';
    else if (name.endsWith('.gradle')) iconClass = 'file-json fa-solid fa-gear';
    else if (name.endsWith('.xml')) iconClass = 'file-json fa-solid fa-file-code';
    
    filesContent[name] = `# File: ${name}\n# Android Studio Physical AI script.`;
    
    const li = document.createElement('li');
    li.className = 'tree-item';
    li.setAttribute('data-file', name);
    li.innerHTML = `
      <div class="tree-item-meta">
        <i class="item-icon ${iconClass}"></i>
        <span class="item-name">${name}</span>
      </div>
      <div class="tree-item-actions">
        <button class="delete-file-btn" data-target="${name}"><i class="fa-regular fa-trash-can"></i></button>
      </div>
    `;
    
    // Add under app/gplc_cnt folder
    const sourceFolder = fileTreeRoot.querySelector('.tree-folder-group:first-child .tree-folder-contents .tree-folder-group:nth-child(2) .tree-folder-contents');
    if (sourceFolder) {
      sourceFolder.appendChild(li);
      setupFileTreeListeners();
      li.click();
      addLogcatLog('INFO', 'System', `Created new workspace file: ${name}`);
    }
  }
};

document.getElementById('new-folder-btn').onclick = () => {
  const folderName = prompt('새 폴더명을 입력하세요:');
  if (folderName) {
    const li = document.createElement('li');
    li.className = 'tree-folder-group';
    li.innerHTML = `
      <div class="tree-folder-header">
        <i class="fa-solid fa-chevron-right folder-arrow"></i>
        <i class="fa-solid fa-folder folder-icon text-yellow"></i>
        <span>${folderName}</span>
      </div>
      <ul class="tree-folder-contents" style="display: none;"></ul>
    `;
    fileTreeRoot.appendChild(li);
    setupFolderToggles();
    addLogcatLog('INFO', 'System', `Created folder: ${folderName}`);
  }
};

document.getElementById('refresh-explorer-btn').onclick = () => {
  addLogcatLog('INFO', 'System', `Reloading cache tree configurations...`);
};

// ==========================================
// Material Synth Inputs
// ==========================================
function updateSliders() {
  valGplcAlign.innerText = `${sliderGplcAlign.value}%`;
  valGplcElastic.innerText = `${(sliderGplcElastic.value / 10).toFixed(1)} GPa`;
  valCntDensity.innerText = `${sliderCntDensity.value}%`;
  valCntTension.innerText = `${sliderCntTension.value} MPa`;
  
  updateEditorContent();
}

sliderGplcAlign.oninput = updateSliders;
sliderGplcElastic.oninput = updateSliders;
sliderCntDensity.oninput = updateSliders;
sliderCntTension.oninput = updateSliders;

meshLow.onclick = () => {
  activeMeshDetail = 'Low';
  meshLow.className = 'swatch-btn active';
  meshMed.className = 'swatch-btn';
  meshHigh.className = 'swatch-btn';
  addLogcatLog('INFO', 'MaterialSynth', 'Matrix mesh detail configuration changed to LOW.');
};
meshMed.onclick = () => {
  activeMeshDetail = 'Medium';
  meshLow.className = 'swatch-btn';
  meshMed.className = 'swatch-btn active';
  meshHigh.className = 'swatch-btn';
  addLogcatLog('INFO', 'MaterialSynth', 'Matrix mesh detail configuration changed to MEDIUM.');
};
meshHigh.onclick = () => {
  activeMeshDetail = 'High';
  meshLow.className = 'swatch-btn';
  meshMed.className = 'swatch-btn';
  meshHigh.className = 'swatch-btn active cyan-swatch';
  addLogcatLog('INFO', 'MaterialSynth', 'Matrix mesh detail configuration changed to HIGH.');
};

// ==========================================
// 3D Canvas Rendering (Physical AI Simulation)
// ==========================================
let rotationAngle = 0;
let scale = 1.0;
let isPanning = false;
let startX, startY;
let offsetX = 0, offsetY = 0;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

window.addEventListener('resize', resizeCanvas);

// Interactive dragging
canvas.onmousedown = (e) => {
  isPanning = true;
  startX = e.clientX;
  startY = e.clientY;
};
window.onmouseup = () => isPanning = false;
canvas.onmousemove = (e) => {
  if (isPanning) {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (autoRotateEnabled) {
      autoRotateEnabled = false;
      viewAutoRotate.classList.remove('active');
    }
    rotationAngle += dx * 0.01;
    offsetY += dy * 0.5;
    startX = e.clientX;
    startY = e.clientY;
  }
};
canvas.onwheel = (e) => {
  e.preventDefault();
  scale += e.deltaY * -0.001;
  scale = Math.min(Math.max(0.5, scale), 2.5);
};

// Overlay toggles
viewCnt.onclick = () => { showCNT = !showCNT; viewCnt.classList.toggle('active', showCNT); };
viewGplc.onclick = () => { showGPLC = !showGPLC; viewGplc.classList.toggle('active', showGPLC); };
viewMatrix.onclick = () => { showMatrix = !showMatrix; viewMatrix.classList.toggle('active', showMatrix); };
viewAutoRotate.onclick = () => {
  autoRotateEnabled = !autoRotateEnabled;
  viewAutoRotate.classList.toggle('active', autoRotateEnabled);
};

// Render Loop
function drawSimulation() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2 + offsetY;
  
  if (autoRotateEnabled) {
    rotationAngle += 0.006;
  }
  
  // Slider values
  const cntDensity = sliderCntDensity.value / 100;
  const cntTension = sliderCntTension.value;
  const gplcAlign = sliderGplcAlign.value / 100;
  const gplcElastic = sliderGplcElastic.value / 100;
  
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  
  // Floor grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  const gridRows = 8;
  for (let i = -gridRows; i <= gridRows; i++) {
    let z1 = -gridRows * gridSize;
    let z2 = gridRows * gridSize;
    let x1 = i * gridSize;
    let x2 = i * gridSize;
    let py1 = 120 + z1 * 0.35;
    let py2 = 120 + z2 * 0.35;
    let px1 = x1 * (1 - z1 * 0.001);
    let px2 = x2 * (1 - z2 * 0.001);
    ctx.beginPath(); ctx.moveTo(px1, py1); ctx.lineTo(px2, py2); ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(-gridRows * gridSize * (1 - i * gridSize * 0.001), 120 + i * gridSize * 0.35);
    ctx.lineTo(gridRows * gridSize * (1 - i * gridSize * 0.001), 120 + i * gridSize * 0.35);
    ctx.stroke();
  }
  
  // Generate coordinates based on device selection
  const joints = [];
  if (currentDevice === 'robot-arm') {
    // Robot Arm coordinate layout
    const numJoints = 5;
    for (let i = 0; i < numJoints; i++) {
      let angle = rotationAngle + (i * 0.45);
      let r = 75 - (i * 12);
      const pulseFactor = Math.sin(Date.now() * 0.002 * gplcElastic + i) * 6 * (1 - gplcAlign);
      let x = Math.sin(angle) * (r + pulseFactor);
      let z = Math.cos(angle) * (r + pulseFactor);
      let y = -120 + (i * 60);
      joints.push({ x, y, z });
    }
  } else if (currentDevice === 'matrix-core') {
    // Spherical CPU Matrix Core
    const numJoints = 8;
    for (let i = 0; i < numJoints; i++) {
      let lat = (i / (numJoints - 1)) * Math.PI - Math.PI/2;
      let lon = rotationAngle + (i * 1.5);
      let r = 70;
      let x = r * Math.cos(lat) * Math.sin(lon);
      let z = r * Math.cos(lat) * Math.cos(lon);
      let y = r * Math.sin(lat);
      joints.push({ x, y, z });
    }
  } else {
    // GPLC Muscle Actuator Chassis (Linear model)
    const numJoints = 6;
    for (let i = 0; i < numJoints; i++) {
      let angle = rotationAngle * 0.5 + (i * 0.8);
      let offset = Math.sin(angle) * 15;
      let x = offset;
      let z = Math.cos(angle) * 10;
      let y = -140 + (i * 55);
      joints.push({ x, y, z });
    }
  }

  // 3D Print plane visualizer
  if (isPrinting) {
    const printY = -140 + (printProgressValue / 100) * 300;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
    ctx.beginPath();
    ctx.ellipse(0, printY, 150, 50, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    
    ctx.strokeStyle = '#00f2fe';
    ctx.beginPath();
    ctx.moveTo(0, printY);
    ctx.lineTo(joints[2].x, joints[2].y);
    ctx.stroke();
  }
  
  // 1. GPLC muscles
  if (showGPLC) {
    ctx.strokeStyle = 'rgba(157, 78, 221, 0.65)';
    ctx.lineWidth = 2 + (gplcAlign * 4);
    for (let i = 0; i < joints.length - 1; i++) {
      const p1 = joints[i];
      const p2 = joints[i + 1];
      if (isPrinting && p1.y > -140 + (printProgressValue / 100) * 300) continue;
      
      const numStrands = 3 + Math.floor(gplcAlign * 3);
      for (let s = 0; s < numStrands; s++) {
        const offset = (s - (numStrands - 1) / 2) * 6;
        ctx.beginPath();
        ctx.moveTo(p1.x + offset, p1.y);
        const cx1 = (p1.x + p2.x) / 2 + Math.sin(rotationAngle + s) * 15 * (1 - gplcAlign);
        const cy1 = (p1.y + p2.y) / 2;
        ctx.quadraticCurveTo(cx1, cy1, p2.x + offset, p2.y);
        ctx.stroke();
      }
    }
  }
  
  // 2. CNT skeleton
  if (showCNT) {
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.8)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < joints.length - 1; i++) {
      const p1 = joints[i];
      const p2 = joints[i + 1];
      if (isPrinting && p1.y > -140 + (printProgressValue / 100) * 300) continue;
      
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      
      const densitySteps = 3 + Math.floor(cntDensity * 6);
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.3)';
      ctx.lineWidth = 0.8;
      for (let step = 0; step <= densitySteps; step++) {
        const t = step / densitySteps;
        const x = p1.x + (p2.x - p1.x) * t;
        const y = p1.y + (p2.y - p1.y) * t;
        const rad = 20 * (1 - t * 0.3);
        ctx.beginPath();
        ctx.ellipse(x, y, rad, rad * 0.3, 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  
  // 3. Matrix nodes
  if (showMatrix) {
    let nodeRadius = 5;
    if (activeMeshDetail === 'Low') nodeRadius = 3;
    if (activeMeshDetail === 'High') nodeRadius = 7;
    
    joints.forEach((joint, idx) => {
      if (isPrinting && joint.y > -140 + (printProgressValue / 100) * 300) return;
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, nodeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '9px Outfit';
      ctx.fillText(`N-${idx + 1}`, joint.x + 10, joint.y + 3);
    });
  }
  
  ctx.restore();
  requestAnimationFrame(drawSimulation);
}

// 3D Printing Trigger
printBtn.onclick = () => {
  if (isPrinting) return;
  isPrinting = true;
  printProgressValue = 0;
  printBtn.classList.add('printing');
  printBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Printing...`;
  
  addLogcatLog('INFO', 'PrinterSlicer', '3D printer slicer initializing...');
  addLogcatLog('INFO', 'PrinterSlicer', `Material configurations loaded. Detail Level: ${activeMeshDetail}`);
  
  const interval = setInterval(() => {
    printProgressValue += 3;
    if (printProgressValue > 100) printProgressValue = 100;
    
    printProgress.style.width = `${printProgressValue}%`;
    printBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Slicing: ${Math.floor(printProgressValue)}%`;
    
    if (printProgressValue === 30) {
      addLogcatLog('DEBUG', 'PrinterHardware', 'Printing carbon-nanotube skeleton structure...');
    } else if (printProgressValue === 60) {
      addLogcatLog('DEBUG', 'PrinterHardware', 'Co-depositing GPLC muscle liquid crystal fibers...');
    } else if (printProgressValue === 90) {
      addLogcatLog('INFO', 'PrinterHardware', 'Synthesizing matrix interlock nodes...');
    }
    
    if (printProgressValue >= 100) {
      clearInterval(interval);
      isPrinting = false;
      printBtn.classList.remove('printing');
      printBtn.innerHTML = `<i class="fa-solid fa-print"></i> 3D Print Design`;
      printProgress.style.width = '0%';
      addLogcatLog('ASSERT', 'PrinterSystem', 'SUCCESS: 3D printing completed without faults.');
      
      appendAgentMessage("3D 프린팅 공정이 정상적으로 마쳤습니다! 컴파일된 코드를 활용하여 물리 로봇 파츠 테스트가 가능합니다.");
    }
  }, 100);
};

// Device selection listener
deviceSelector.onchange = () => {
  currentDevice = deviceSelector.value;
  addLogcatLog('INFO', 'DeviceManager', `Active design target updated to: ${deviceSelector.options[deviceSelector.selectedIndex].text}`);
};

// ==========================================
// Logcat Filters & Console Tabbing
// ==========================================

function renderConsole() {
  terminalScreen.innerHTML = '';
  
  if (currentBottomTab === 'logcat') {
    // Show filter elements
    logcatFilterControls.style.display = 'flex';
    
    const activeLevel = logcatLevelSelect.value;
    const filterQuery = logcatSearchBar.value.toLowerCase();
    
    const items = consoleLogs.logcat.filter(log => {
      const matchLevel = logSeverityOrder[log.level] >= logSeverityOrder[activeLevel];
      
      let matchQuery = true;
      if (filterQuery) {
        const textMatch = log.text.toLowerCase().includes(filterQuery);
        const tagMatch = log.tag.toLowerCase().includes(filterQuery);
        matchQuery = textMatch || tagMatch;
      }
      return matchLevel && matchQuery;
    });
    
    items.forEach(log => {
      const div = document.createElement('div');
      div.className = `terminal-line log-${log.level.toLowerCase()}`;
      div.innerHTML = `
        <span class="terminal-prefix">${log.time} ${log.pid}</span>
        <span style="font-weight:700; color:var(--color-cyan); min-width:80px;">[${log.tag}]</span>
        <span>${log.text}</span>
      `;
      terminalScreen.appendChild(div);
    });
    
  } else if (currentBottomTab === 'build') {
    logcatFilterControls.style.display = 'none';
    
    consoleLogs.build.forEach(log => {
      const div = document.createElement('div');
      div.className = 'terminal-line';
      let style = 'color:#abb2bf;';
      if (log.text.includes('BUILD SUCCESSFUL')) {
        style = 'color:var(--color-success); font-weight:bold;';
      } else if (log.text.includes('> Task')) {
        style = 'color:var(--color-cyan);';
      }
      div.innerHTML = `<span style="${style}">${log.text}</span>`;
      terminalScreen.appendChild(div);
    });
    
  } else {
    // Terminal Tab
    logcatFilterControls.style.display = 'none';
    
    consoleLogs.terminal.forEach(log => {
      const div = document.createElement('div');
      div.className = `terminal-line ${log.type || ''}`;
      
      let prefix = '$';
      if (log.type === 'info') prefix = '[INFO]';
      else if (log.type === 'success') prefix = '[SUCCESS]';
      else if (log.type === 'warning') prefix = '[WARN]';
      
      div.innerHTML = `
        <span class="terminal-prefix">${prefix}</span>
        <span>${log.text}</span>
      `;
      terminalScreen.appendChild(div);
    });
  }
  
  terminalScreen.scrollTop = terminalScreen.scrollHeight;
}

// Tab Switch events
document.querySelectorAll('.console-tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.console-tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentBottomTab = btn.getAttribute('data-tab');
    renderConsole();
  };
});

logcatLevelSelect.onchange = renderConsole;
logcatSearchBar.oninput = renderConsole;
clearConsoleBtn.onclick = () => {
  if (currentBottomTab === 'logcat') {
    consoleLogs.logcat = [];
  } else if (currentBottomTab === 'build') {
    consoleLogs.build = [];
  } else {
    consoleLogs.terminal = [];
  }
  renderConsole();
};

// ==========================================
// Android Studio Run & Debug & Sync buttons
// ==========================================

runBtn.onclick = () => {
  const config = runConfigSelector.value;
  addLogcatLog('INFO', 'AndroidGradle', `Triggering task compile for configuration: '${config}'`);
  
  // Open Build Tab
  document.getElementById('tab-btn-build').click();
  consoleLogs.build = [
    { text: 'Starting Gradle Build daemon...' },
    { text: '> Configure project :app' },
    { text: `> Compiling target for device ${deviceSelector.options[deviceSelector.selectedIndex].text}...` }
  ];
  renderConsole();
  
  let percent = 0;
  const interval = setInterval(() => {
    percent += 20;
    consoleLogs.build.push({ text: `Building sources... ${percent}%` });
    renderConsole();
    
    if (percent >= 100) {
      clearInterval(interval);
      consoleLogs.build.push({ text: '> Task :app:compileJavaWithJavac UP-TO-DATE' });
      consoleLogs.build.push({ text: '> Task :app:assembleDebug' });
      consoleLogs.build.push({ text: 'BUILD SUCCESSFUL in 1.4s' });
      renderConsole();
      
      // Open logcat and load application logs
      setTimeout(() => {
        document.getElementById('tab-btn-logcat').click();
        addLogcatLog('INFO', 'AndroidRuntime', 'Application loaded on Physical Simulator.');
        addLogcatLog('INFO', 'PhyAIMat', 'GPLC activation voltage threshold set to 5.4V.');
        addLogcatLog('INFO', 'PhyAIMat', `Mesh rendering loaded using ${activeMeshDetail} density specs.`);
      }, 500);
    }
  }, 200);
};

debugBtn.onclick = () => {
  runBtn.click();
  setTimeout(() => {
    addLogcatLog('DEBUG', 'Debugger', 'Attaching debugger thread context...');
    addLogcatLog('DEBUG', 'Debugger', 'Hardware breakpoint linked on GPLC activation node 3.');
  }, 1800);
};

gradleSyncBtn.onclick = () => {
  addLogcatLog('INFO', 'AndroidGradle', 'Syncing project dependencies with build.gradle files...');
  gradleSyncBtn.querySelector('i').classList.add('fa-spin');
  
  setTimeout(() => {
    gradleSyncBtn.querySelector('i').classList.remove('fa-spin');
    addLogcatLog('INFO', 'AndroidGradle', 'Gradle Sync Successful. Loaded org.phyaimat:gplc-actuator:3.4.1');
    alert('Gradle Sync Completed Successfully.');
  }, 1000);
};

// ==========================================
// Agent Chatbot AI Interaction
// ==========================================
function appendUserMessage(text) {
  const msg = document.createElement('div');
  msg.className = 'chat-message user';
  msg.innerHTML = `
    <span class="message-sender">정구영 엔지니어</span>
    <div class="message-bubble">${text}</div>
  `;
  chatMessagesContainer.appendChild(msg);
  chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

function appendAgentMessage(text) {
  const msg = document.createElement('div');
  msg.className = 'chat-message agent';
  
  const senderSpan = document.createElement('span');
  senderSpan.className = 'message-sender';
  senderSpan.innerText = 'Physical AI Agent';
  
  const bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'message-bubble';
  
  msg.appendChild(senderSpan);
  msg.appendChild(bubbleDiv);
  chatMessagesContainer.appendChild(msg);
  chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
  
  let index = 0;
  const interval = setInterval(() => {
    bubbleDiv.innerHTML = text.substring(0, index);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    index += 3;
    if (index >= text.length + 3) {
      clearInterval(interval);
      bubbleDiv.innerHTML = text;
    }
  }, 8);
}

function processAgentResponse(userInput) {
  const lowerInput = userInput.toLowerCase();
  addLogcatLog('INFO', 'AIAgent', `Analyzing user query: "${userInput}"`);
  
  setTimeout(() => {
    if (lowerInput.includes('gplc') && lowerInput.includes('코드')) {
      appendAgentMessage(`GPLC 섬유 수축 제어 모듈에 들어갈 C++ / Python 스니펫입니다:
<pre style="background:rgba(0,0,0,0.35); padding:6px; border-radius:4px; font-family:var(--font-code); font-size:11px; color:var(--color-cyan); margin-top:6px; overflow-x:auto;">
// build.gradle에 org.phyaimat:gplc-actuator 임포트 확인
import org.phyaimat.gplc.GPLCActuator;

GPLCActuator actuator = new GPLCActuator();
actuator.setAlignment(${sliderGplcAlign.value / 100});
actuator.setVoltage(5.4);
actuator.contract();
</pre>
해당 코드는 Android Studio 하드웨어 라이브러리와 동기화됩니다.`);
      
    } else if (lowerInput.includes('최적화') || lowerInput.includes('optimize')) {
      sliderCntDensity.value = 80;
      sliderCntTension.value = 180;
      sliderGplcAlign.value = 75;
      sliderGplcElastic.value = 65;
      updateSliders();
      
      appendAgentMessage("CNT 뼈대 구조와 GPLC 근육 정렬도를 각각 <strong>80%</strong>, <strong>75%</strong>로 최적화하고 3D 기계 렌더링에 실시간 동기화 완료했습니다. 강도 계수가 조정되었습니다.");
      addLogcatLog('INFO', 'MaterialSynth', 'Material properties optimized by AI Agent feedback.');
      
    } else if (lowerInput.includes('manifest') || lowerInput.includes('권한')) {
      appendAgentMessage("하드웨어 연결을 보장하려면 <code>AndroidManifest.xml</code>에 아래 권한이 필요합니다:<br><code>&lt;uses-permission android:name=\"android.permission.ACCESS_CNT_SKELETON\" /&gt;</code><br>해당 선언은 <code>AndroidManifest.xml</code> 탭에서 수정하실 수 있습니다.");
      
    } else if (lowerInput.includes('gradle') || lowerInput.includes('디펜던시')) {
      appendAgentMessage("<code>build.gradle</code> 디펜던시에 GPLC/CNT 물리 제어 모듈 라이브러리가 포함되어야 빌드가 통과합니다. 현재 <code>dependencies</code> 블럭에 <code>implementation 'org.phyaimat:gplc-actuator:3.4.1'</code>가 추가되어 컴파일 가능한 상태입니다.");
      
    } else {
      appendAgentMessage(`요청사항: "${userInput}" 분석완료.

Android Studio 사양에 맞춰 <strong>PhyAIMat</strong> 환경에서 CNT 및 GPLC 물리 모형을 제어합니다.
빌드 테스트를 원하시면 상단 툴바의 <strong>Green Play 버튼(Run)</strong>을 누르시거나 Gradle Sync를 진행해주세요.`);
    }
  }, 500);
}

// Click Suggestion pills
suggestionPills.forEach(pill => {
  pill.onclick = () => {
    const promptText = pill.getAttribute('data-prompt');
    appendUserMessage(promptText);
    processAgentResponse(promptText);
  };
});

function handleChatSubmit() {
  const text = chatUserTextInput.value.trim();
  if (text) {
    appendUserMessage(text);
    chatUserTextInput.value = '';
    processAgentResponse(text);
  }
}

chatSendBtn.onclick = handleChatSubmit;
chatUserTextInput.onkeydown = (e) => {
  if (e.key === 'Enter') handleChatSubmit();
};

// ==========================================
// GitHub Authentication Modal Actions
// ==========================================
githubAuthBtn.onclick = () => {
  if (isGithubLoggedIn) {
    if (confirm('Github 계정 연동을 해제하시겠습니까?')) {
      isGithubLoggedIn = false;
      githubAuthText.innerText = 'Github Sync';
      githubAuthBtn.classList.remove('logged-in');
      addLogcatLog('WARN', 'Github', 'Github connection revoked.');
    }
  } else {
    githubModal.classList.add('active');
  }
};

modalCancelBtn.onclick = () => {
  githubModal.classList.remove('active');
};

modalLoginBtn.onclick = () => {
  isGithubLoggedIn = true;
  githubModal.classList.remove('active');
  githubAuthText.innerText = 'jeong-guyoung';
  githubAuthBtn.classList.add('logged-in');
  
  addLogcatLog('INFO', 'Github', 'Github authenticated. Repository connected: PhyAIMat/main.');
  
  triggerGithubActionsCompile();
};

function triggerGithubActionsCompile() {
  setTimeout(() => {
    ghaRunner.classList.add('active');
    
    const compileLogs = [
      { text: 'git push origin main' },
      { text: 'GitHub Actions: Workflow "Gradle Windows App Build" triggered.' },
      { text: 'GitHub Actions: Running setup-gradle task...' },
      { text: 'GitHub Actions: Compiling GPLC / CNT Native bindings C++ files...' },
      { text: 'GitHub Actions: Linking Isaac Sim libraries and Android SDK libraries...' },
      { text: 'GitHub Actions: Assembling standalone Windows EXE app...' },
      { text: 'GitHub Actions: Built executable successfully: builds/bin/PhyAIMat_setup.exe' }
    ];
    
    let i = 0;
    const interval = setInterval(() => {
      const log = compileLogs[i];
      consoleLogs.build.push({ text: `[GHA-BUILD] ${log.text}` });
      if (currentBottomTab === 'build') renderConsole();
      
      i++;
      if (i >= compileLogs.length) {
        clearInterval(interval);
        setTimeout(() => {
          ghaRunner.classList.remove('active');
          addLogcatLog('ASSERT', 'GHA-System', 'Windows standalone app build compiled. PhyAIMat_setup.exe is ready for download.');
          appendAgentMessage("GitHub Actions에서 윈도우 단독 설치 패키지인 <code>PhyAIMat_setup.exe</code> 빌드가 완료되어 릴리즈 페이지에 저장되었습니다!");
        }, 1200);
      }
    }, 600);
  }, 1000);
}

// Initializer
function init() {
  resizeCanvas();
  updateSliders();
  setupFolderToggles();
  setupFileTreeListeners();
  renderConsole();
  
  // Set default view buttons active states
  viewCnt.classList.add('active');
  viewGplc.classList.add('active');
  viewMatrix.classList.add('active');
  viewAutoRotate.classList.add('active');
  
  requestAnimationFrame(drawSimulation);
  addLogcatLog('INFO', 'System', 'Welcome to PhyAIMat IDE with Android Studio specifications.');
}

window.onload = init;
