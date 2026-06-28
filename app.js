// Document Selectors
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

// Console / Terminal UI
const terminalScreen = document.getElementById('terminal-screen');
const tabTerminal = document.getElementById('tab-terminal');
const tabGha = document.getElementById('tab-gha');
const tabIsaacLogs = document.getElementById('tab-isaac-logs');
const clearConsoleBtn = document.getElementById('clear-console-btn');

// GitHub Modal & Auth
const githubAuthBtn = document.getElementById('github-auth-btn');
const githubAuthText = document.getElementById('github-auth-text');
const githubModal = document.getElementById('github-modal');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalLoginBtn = document.getElementById('modal-login-btn');
const ghaRunner = document.getElementById('gha-runner');

// App State
let activeFile = 'main.py';
let isGithubLoggedIn = false;
let currentConsoleTab = 'terminal';
let autoRotateEnabled = true;
let isPrinting = false;
let printProgressValue = 0;
let activeMeshDetail = 'Medium'; // Low, Medium, High

// Overlay visibility flags
let showCNT = true;
let showGPLC = true;
let showMatrix = true;

// Mock File Contents
const filesContent = {
  'main.py': `import isaac_sim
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

  'muscle_actuator.gplc': `# Graphene Polymer Liquid Crystal (GPLC) Structural Matrix configuration
[ActuatorSpecs]
AlignmentMode = Radial
ResponseTime = 12ms
VoltageThreshold = 5.4V
ThermalExpansion = Negligible
GPLCAlignment = {gplc_align_val}
ElasticModulus = {gplc_elastic_val} GPa`,

  'carbon_chassis.cnt': `# Carbon Nano Tube (CNT) Framework Definition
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

  'isaac_bridge.py': `import socket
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
}`
};

// Log Arrays
const logs = {
  terminal: [
    { type: 'command', text: 'python init_phy_ai_engine.py' },
    { type: 'info', text: 'Initializing Physical AI Matrix design space...' },
    { type: 'success', text: 'GPLC & CNT Materials simulation engine loaded.' },
    { type: 'success', text: 'Connected to Isaac Sim simulator on localhost:30000' },
    { type: 'warning', text: 'Github actions workflow: .github/workflows/deploy.yml matches no previous runs.' },
    { type: 'default', text: 'Ready to design, print, and compile.' }
  ],
  gha: [
    { type: 'info', text: 'GitHub Actions runner initialized (Ubuntu-latest)...' },
    { type: 'info', text: 'Checking repository credentials...' },
    { type: 'warning', text: 'No active deployment token found. Running local build test.' },
    { type: 'default', text: 'Waiting for Git Push triggers to compile .exe executable files.' }
  ],
  'isaac-logs': [
    { type: 'info', text: 'Omniverse Kit SDK: Version 104.2-release' },
    { type: 'info', text: 'Loading extension: omni.isaac.sim.bridge...' },
    { type: 'success', text: 'Web RTC Server started successfully.' },
    { type: 'default', text: '[Bridge] Connected client: 127.0.0.1:49921' },
    { type: 'info', text: 'Physics Solver time: 0.12ms (average)' }
  ]
};

// ==========================================
// 1. Editor Logic
// ==========================================

function updateEditorContent() {
  let content = filesContent[activeFile] || "";
  
  // Format variables dynamically for reactive feel
  if (activeFile === 'main.py') {
    content = content
      .replace('{cnt_density}', (sliderCntDensity.value / 100).toFixed(2))
      .replace('{cnt_tension}', sliderCntTension.value)
      .replace('{gplc_align}', (sliderGplcAlign.value / 100).toFixed(2))
      .replace('{gplc_elastic}', (sliderGplcElastic.value / 10).toFixed(1));
  } else if (activeFile === 'muscle_actuator.gplc') {
    content = content
      .replace('{gplc_align_val}', (sliderGplcAlign.value / 100).toFixed(2))
      .replace('{gplc_elastic_val}', (sliderGplcElastic.value / 10).toFixed(1));
  } else if (activeFile === 'carbon_chassis.cnt') {
    content = content
      .replace('{cnt_density_val}', (sliderCntDensity.value / 100).toFixed(2))
      .replace('{cnt_tension_val}', sliderCntTension.value);
  }

  // Syntax highlighting mock
  const highlighted = syntaxHighlight(content, activeFile);
  codeBox.innerHTML = highlighted;

  // Update line numbers
  const lines = content.split('\n').length;
  lineNumbers.innerHTML = Array.from({ length: lines }, (_, i) => `<div>${i + 1}</div>`).join('');
}

function syntaxHighlight(code, filename) {
  // Simple regex-based syntax highlight simulation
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
  } else if (filename.endsWith('.gplc') || filename.endsWith('.cnt')) {
    escaped = escaped
      .replace(/(\[.*?\])/g, '<span class="class">$1</span>')
      .replace(/(#.*?)$/gm, '<span class="comment">$1</span>')
      .replace(/(\b\d+(\.\d+)?\b)/g, '<span class="number">$1</span>')
      .replace(/\b(AlignmentMode|ResponseTime|VoltageThreshold|ThermalExpansion|GPLCAlignment|ElasticModulus|CNTDensity|CNTTension|MatrixSymmetric|StructuralNodes)\b/g, '<span class="keyword">$1</span>');
  } else if (filename.endsWith('.json')) {
    escaped = escaped
      .replace(/(\".*?\")(?=\s*:)/g, '<span class="keyword">$1</span>')
      .replace(/(:\s*\d+(\.\d+)?)/g, ': <span class="number">$1</span>')
      .replace(/(\btrue\b|\bfalse\b|\bnull\b)/g, '<span class="builtin">$1</span>')
      .replace(/(\".*?\")/g, '<span class="string">$1</span>');
  }
  return escaped;
}

// ==========================================
// 2. File Explorer & Actions
// ==========================================

function setupFileTreeListeners() {
  const items = fileTreeRoot.querySelectorAll('.tree-item');
  items.forEach(item => {
    item.onclick = (e) => {
      // Don't trigger if user clicked delete button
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
        addTerminalLog('info', `File deleted from explorer: ${targetFile}`);
        if (activeFile === targetFile) {
          // Switch to first remaining
          const remaining = fileTreeRoot.querySelector('.tree-item');
          if (remaining) {
            remaining.click();
          } else {
            codeBox.innerHTML = '';
            lineNumbers.innerHTML = '';
            editorTabFile.innerText = 'No File Open';
          }
        }
      }
    };
  });
}

document.getElementById('new-file-btn').onclick = () => {
  const name = prompt('새 파일명을 입력하세요 (예: test_model.py, config.json):');
  if (name) {
    let iconClass = 'file-py fa-brands fa-python';
    if (name.endsWith('.gplc')) iconClass = 'file-gplc fa-solid fa-atom';
    else if (name.endsWith('.cnt')) iconClass = 'file-cnt fa-solid fa-circle-nodes';
    else if (name.endsWith('.json')) iconClass = 'file-json fa-regular fa-file-code';
    
    filesContent[name] = `# New workspace file: ${name}\n# Let's write physical AI design components.`;
    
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
    fileTreeRoot.appendChild(li);
    addTerminalLog('success', `Created file: ${name}`);
    setupFileTreeListeners();
    li.click();
  }
};

document.getElementById('new-folder-btn').onclick = () => {
  const folderName = prompt('새 폴더명을 입력하세요:');
  if (folderName) {
    const li = document.createElement('li');
    li.className = 'tree-item';
    li.innerHTML = `
      <div class="tree-item-meta" style="opacity: 0.7;">
        <i class="item-icon folder fa-solid fa-folder"></i>
        <span class="item-name">${folderName}</span>
      </div>
    `;
    fileTreeRoot.appendChild(li);
    addTerminalLog('info', `Created folder: ${folderName}`);
  }
};

document.getElementById('refresh-explorer-btn').onclick = () => {
  addTerminalLog('info', `File system cache refreshed.`);
};

// ==========================================
// 3. Material Synths & Slider Sync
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
  meshLow.classList.add('active');
  meshMed.classList.remove('active');
  meshHigh.classList.remove('active');
  addTerminalLog('info', `Matrix Mesh resolution set to LOW.`);
};

meshMed.onclick = () => {
  activeMeshDetail = 'Medium';
  meshLow.classList.remove('active');
  meshMed.classList.add('active');
  meshHigh.classList.remove('active');
  addTerminalLog('info', `Matrix Mesh resolution set to MEDIUM.`);
};

meshHigh.onclick = () => {
  activeMeshDetail = 'High';
  meshLow.classList.remove('active');
  meshMed.classList.remove('active');
  meshHigh.classList.add('active');
  addTerminalLog('info', `Matrix Mesh resolution set to HIGH.`);
};

// ==========================================
// 4. 3D Canvas Rendering (Physical AI Simulation)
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

// Setup mouse controls for rotating / zooming the canvas structure manually
canvas.onmousedown = (e) => {
  isPanning = true;
  startX = e.clientX;
  startY = e.clientY;
};

window.onmouseup = () => {
  isPanning = false;
};

canvas.onmousemove = (e) => {
  if (isPanning) {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    
    if (autoRotateEnabled) {
      autoRotateEnabled = false;
      viewAutoRotate.classList.remove('active');
      addTerminalLog('info', '3D rotation mode switched to Manual control.');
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

// UI Toggles for Overlay
viewCnt.onclick = () => {
  showCNT = !showCNT;
  viewCnt.classList.toggle('active', showCNT);
};

viewGplc.onclick = () => {
  showGPLC = !showGPLC;
  viewGplc.classList.toggle('active', showGPLC);
};

viewMatrix.onclick = () => {
  showMatrix = !showMatrix;
  viewMatrix.classList.toggle('active', showMatrix);
};

viewAutoRotate.onclick = () => {
  autoRotateEnabled = !autoRotateEnabled;
  viewAutoRotate.classList.toggle('active', autoRotateEnabled);
  if (autoRotateEnabled) {
    addTerminalLog('info', 'Auto-rotation simulation active.');
  }
};

// Draw simulation loop
function drawSimulation() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2 + offsetY;
  
  if (autoRotateEnabled) {
    rotationAngle += 0.008;
  }
  
  // Variables from sliders that dynamically morph the 3D model:
  const cntDensity = sliderCntDensity.value / 100;
  const cntTension = sliderCntTension.value;
  const gplcAlign = sliderGplcAlign.value / 100;
  const gplcElastic = sliderGplcElastic.value / 100;
  
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  
  // Draw base floor grid (Isaac Sim floor grid)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  const gridRows = 8;
  for (let i = -gridRows; i <= gridRows; i++) {
    // X lines
    let z1 = -gridRows * gridSize;
    let z2 = gridRows * gridSize;
    let x1 = i * gridSize;
    let x2 = i * gridSize;
    
    // Project simple 3D
    let py1 = 120 + z1 * 0.4;
    let py2 = 120 + z2 * 0.4;
    let px1 = x1 * (1 - z1 * 0.001);
    let px2 = x2 * (1 - z2 * 0.001);
    ctx.beginPath();
    ctx.moveTo(px1, py1);
    ctx.lineTo(px2, py2);
    ctx.stroke();
    
    // Y lines
    ctx.beginPath();
    ctx.moveTo(-gridRows * gridSize * (1 - i * gridSize * 0.001), 120 + i * gridSize * 0.4);
    ctx.lineTo(gridRows * gridSize * (1 - i * gridSize * 0.001), 120 + i * gridSize * 0.4);
    ctx.stroke();
  }
  
  // Define 3D joint nodes of the robotic arm
  const numJoints = 5;
  const joints = [];
  
  let currentY = 100;
  let currentX = 0;
  let currentZ = 0;
  
  for (let i = 0; i < numJoints; i++) {
    // Generate organic/mechanical joint coordinates
    let angle = rotationAngle + (i * 0.4);
    let r = 80 - (i * 12);
    
    // Animate a bit based on GPLC Elastic Modulus (representing contraction)
    const pulseFactor = Math.sin(Date.now() * 0.003 * gplcElastic + i) * 8 * (1 - gplcAlign);
    
    let x = Math.sin(angle) * (r + pulseFactor);
    let z = Math.cos(angle) * (r + pulseFactor);
    let y = -140 + (i * 65);
    
    joints.push({ x, y, z });
  }

  // Draw 3D printing plane indicator (when printing)
  if (isPrinting) {
    const printY = -140 + (printProgressValue / 100) * 300;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, printY, 160, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Draw neon laser point connecting to model
    ctx.strokeStyle = '#00f2fe';
    ctx.beginPath();
    ctx.moveTo(0, printY);
    ctx.lineTo(joints[2].x, joints[2].y);
    ctx.stroke();
  }
  
  // 1. Draw GPLC Muscle fibers (purple, curvy)
  if (showGPLC) {
    ctx.strokeStyle = 'rgba(157, 78, 221, 0.7)';
    ctx.lineWidth = 3 + (gplcAlign * 5);
    
    // Let's draw wrapping muscle fibers between joints
    for (let i = 0; i < joints.length - 1; i++) {
      const p1 = joints[i];
      const p2 = joints[i + 1];
      
      // Determine printing clip (only draw what is printed)
      if (isPrinting) {
        if (p1.y > -140 + (printProgressValue / 100) * 300) continue;
      }
      
      const numStrands = 3 + Math.floor(gplcAlign * 4);
      for (let s = 0; s < numStrands; s++) {
        const offset = (s - (numStrands - 1) / 2) * 8;
        ctx.beginPath();
        ctx.moveTo(p1.x + offset, p1.y);
        
        // Control point for curve
        const cx1 = (p1.x + p2.x) / 2 + Math.sin(rotationAngle + s) * 20 * (1 - gplcAlign);
        const cy1 = (p1.y + p2.y) / 2;
        
        ctx.quadraticCurveTo(cx1, cy1, p2.x + offset, p2.y);
        ctx.stroke();
      }
    }
  }
  
  // 2. Draw CNT skeleton structure (cyan, straight lines)
  if (showCNT) {
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.85)';
    ctx.lineWidth = 1.5;
    
    for (let i = 0; i < joints.length - 1; i++) {
      const p1 = joints[i];
      const p2 = joints[i + 1];
      
      // Print clipping
      if (isPrinting) {
        if (p1.y > -140 + (printProgressValue / 100) * 300) continue;
      }
      
      // Draw skeletal main bone
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      
      // Draw carbon cage struts surrounding the bone depending on CNT density
      const densitySteps = 3 + Math.floor(cntDensity * 8);
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.35)';
      ctx.lineWidth = 1;
      
      for (let step = 0; step <= densitySteps; step++) {
        const t = step / densitySteps;
        const x = p1.x + (p2.x - p1.x) * t;
        const y = p1.y + (p2.y - p1.y) * t;
        
        // Strut circle
        const rad = 25 * (1 - t * 0.4);
        ctx.beginPath();
        ctx.ellipse(x, y, rad, rad * 0.3, 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  
  // 3. Draw Matrix Interlock Nodes (golden/orange nodes)
  if (showMatrix) {
    let nodeRadius = 5;
    if (activeMeshDetail === 'Low') nodeRadius = 3;
    if (activeMeshDetail === 'High') nodeRadius = 7;
    
    joints.forEach((joint, idx) => {
      // Print clipping
      if (isPrinting) {
        if (joint.y > -140 + (printProgressValue / 100) * 300) return;
      }
      
      // Glow
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 10;
      
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, nodeRadius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0; // reset glow
      
      // Node label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '10px Outfit';
      ctx.fillText(`J-${idx + 1}`, joint.x + 12, joint.y + 3);
    });
  }
  
  ctx.restore();
  
  requestAnimationFrame(drawSimulation);
}

// 3D Print Design Simulation Trigger
printBtn.onclick = () => {
  if (isPrinting) return;
  
  isPrinting = true;
  printProgressValue = 0;
  printBtn.classList.add('printing');
  printBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Printing (0%)`;
  
  addTerminalLog('info', '3D Printer connected. Initializing structure layout...');
  addTerminalLog('info', `Exporting CNT mesh design (Detail: ${activeMeshDetail}, Density: ${sliderCntDensity.value}%)...`);
  addTerminalLog('info', `Configuring GPLC liquid crystal alignments (Align: ${sliderGplcAlign.value}%)...`);
  addTerminalLog('command', 'Executing GHA printer workflow: run_print_slicer.exe');
  
  const interval = setInterval(() => {
    printProgressValue += 2.5;
    if (printProgressValue > 100) printProgressValue = 100;
    
    printProgress.style.width = `${printProgressValue}%`;
    printBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Printing (${Math.floor(printProgressValue)}%)`;
    
    if (printProgressValue === 25) {
      addTerminalLog('info', 'Printing base baseplate nodes using carbon nanotubes...');
    } else if (printProgressValue === 50) {
      addTerminalLog('info', 'Injecting graphene polymer liquid crystal acting fiber layers...');
    } else if (printProgressValue === 75) {
      addTerminalLog('info', 'Consolidating structural matrices and interlocking joints...');
    }
    
    if (printProgressValue >= 100) {
      clearInterval(interval);
      isPrinting = false;
      printBtn.classList.remove('printing');
      printBtn.innerHTML = `<i class="fa-solid fa-print"></i> 3D Print Design`;
      printProgress.style.width = '0%';
      addTerminalLog('success', 'Physical AI Matrix Structure 3D-Printed Successfully!');
      
      // Auto reply chatbot
      appendAgentMessage("3D 프린팅 작업이 성공적으로 완료되었습니다! 출력된 GPLC 및 CNT 하이브리드 바디를 물리 환경에서 즉시 테스트해볼 수 있도록 Isaac Sim에 모델 로딩이 준비되었습니다.");
    }
  }, 120);
};

// ==========================================
// 5. Console Terminal Logs System
// ==========================================

function addTerminalLog(type, text) {
  // Push log into memory
  const now = new Date();
  const timeStr = now.toTimeString().split(' ')[0];
  
  let prefix = '';
  if (type === 'info') prefix = '[INFO]';
  else if (type === 'success') prefix = '[SUCCESS]';
  else if (type === 'warning') prefix = '[WARN]';
  else if (type === 'error') prefix = '[ERROR]';
  else if (type === 'command') prefix = '>';
  
  const logObj = { type, text: `${prefix} ${text}` };
  
  logs.terminal.push(logObj);
  // Cap terminal logs size
  if (logs.terminal.length > 50) logs.terminal.shift();
  
  // Render immediately if on current tab
  if (currentConsoleTab === 'terminal') {
    renderLogs('terminal');
  }
}

function renderLogs(tabKey) {
  terminalScreen.innerHTML = '';
  const currentLogs = logs[tabKey] || [];
  
  currentLogs.forEach(log => {
    const div = document.createElement('div');
    div.className = `terminal-line ${log.type || ''}`;
    
    // Split prefix and message
    const isCmd = log.type === 'command';
    const splitIndex = log.text.indexOf(' ');
    const prefix = splitIndex !== -1 ? log.text.substring(0, splitIndex) : '';
    const body = splitIndex !== -1 ? log.text.substring(splitIndex + 1) : log.text;
    
    div.innerHTML = `
      <span class="terminal-prefix">${prefix}</span>
      <span>${body}</span>
    `;
    terminalScreen.appendChild(div);
  });
  
  // Auto scroll to bottom
  terminalScreen.scrollTop = terminalScreen.scrollHeight;
}

tabTerminal.onclick = () => {
  currentConsoleTab = 'terminal';
  tabTerminal.className = 'console-tab active';
  tabGha.className = 'console-tab';
  tabIsaacLogs.className = 'console-tab';
  renderLogs('terminal');
};

tabGha.onclick = () => {
  currentConsoleTab = 'gha';
  tabTerminal.className = 'console-tab';
  tabGha.className = 'console-tab active';
  tabIsaacLogs.className = 'console-tab';
  renderLogs('gha');
};

tabIsaacLogs.onclick = () => {
  currentConsoleTab = 'isaac-logs';
  tabTerminal.className = 'console-tab';
  tabGha.className = 'console-tab';
  tabIsaacLogs.className = 'console-tab active';
  renderLogs('isaac-logs');
};

clearConsoleBtn.onclick = () => {
  logs[currentConsoleTab] = [];
  renderLogs(currentConsoleTab);
};

// ==========================================
// 6. Agent Chatbot AI Interaction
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
  
  // Streaming text simulation
  let index = 0;
  const interval = setInterval(() => {
    // Add raw HTML or text character-by-character roughly
    bubbleDiv.innerHTML = text.substring(0, index);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    index += 3;
    if (index >= text.length + 3) {
      clearInterval(interval);
      bubbleDiv.innerHTML = text; // ensure complete rendering (including markdown/html tag formatting)
    }
  }, 10);
}

function processAgentResponse(userInput) {
  const lowerInput = userInput.toLowerCase();
  
  // Log prompt in terminal as command
  addTerminalLog('command', `ai-agent --prompt "${userInput}"`);
  
  setTimeout(() => {
    // Rule matching for interactive feel
    if (lowerInput.includes('gplc') && lowerInput.includes('코드')) {
      appendAgentMessage(`GPLC 액추에이터의 전압 제어 및 수축을 모사하는 Python 코드입니다:
<pre style="background:rgba(0,0,0,0.3); padding:8px; border-radius:6px; font-family:var(--font-code); font-size:11.5px; color:var(--color-cyan); margin-top:8px; overflow-x:auto;">
def activate_gplc_fiber(voltage, alignment):
    # GPLC alignment factor
    factor = alignment * 0.95
    actuation_rate = voltage * factor
    print(f"[MAT] GPLC Actuation: {actuation_rate}%")
    return actuation_rate
</pre>
이 코드를 <code>main.py</code>에 병합하시겠습니까?`);
      
    } else if (lowerInput.includes('최적화') || lowerInput.includes('optimize')) {
      // Modifies sliders automatically!
      sliderCntDensity.value = 80;
      sliderCntTension.value = 180;
      sliderGplcAlign.value = 75;
      sliderGplcElastic.value = 65;
      updateSliders();
      
      appendAgentMessage("CNT 뼈대 밀도를 <strong>80%</strong>, 인장 장력을 <strong>180 MPa</strong>로 높이고 GPLC 정렬도를 <strong>75%</strong>로 조정하여 하드웨어 물리 기계 구조에 강도를 더했습니다. 3D 캔버스에서 변경된 물리 구조를 확인해보세요.");
      addTerminalLog('success', 'Physical AI material parameters synchronized & optimized by Agent.');
      
    } else if (lowerInput.includes('isaac') || lowerInput.includes('아이작')) {
      appendAgentMessage("<code>Isaac Sim</code>과의 연동 상태가 양호합니다. 물리 브릿지 포트 30000을 통해 실시간 3D 렌더링 궤적이 시뮬레이터와 동기화되고 있습니다. 시뮬레이션 물리 충돌 설정은 <code>physics_settings.json</code>에서 조정 가능합니다.");
      
    } else if (lowerInput.includes('3d') && (lowerInput.includes('시간') || lowerInput.includes('프린트'))) {
      const gplcDensityVal = sliderGplcAlign.value;
      const cntDensityVal = sliderCntDensity.value;
      const printTime = ((gplcDensityVal * 0.1) + (cntDensityVal * 0.15) * (activeMeshDetail === 'High' ? 1.5 : 1.0)).toFixed(1);
      appendAgentMessage(`현재 재료 합성 사양에 맞춘 3D 프린터 예상 소요 시간은 약 <strong>${printTime}시간</strong>입니다. (메쉬 디테일: ${activeMeshDetail}, CNT 밀도: ${cntDensityVal}%)`);
      
    } else {
      appendAgentMessage(`요청하신 내용: "${userInput}"을 분석하고 있습니다. 

현재 Matrix 구조(GPLC & CNT) 디자인을 3D 시트 상에서 렌더링하는 중입니다. 
- <b>CNT (뼈대)</b>: 탄소 나노 튜브의 조직 구조를 3D 출력 경로에 맞게 계산.
- <b>GPLC (근육)</b>: 그래핀 폴리머 액정의 구조적 & 조직적 배열 상태 조정.

기능에 대해 더 상세한 정보를 원하시면 <code>Material Specs</code>를 최적화하거나 3D 프린트 명령을 실행해보세요.`);
    }
  }, 600);
}

// Click Suggestion pills
suggestionPills.forEach(pill => {
  pill.onclick = () => {
    const promptText = pill.getAttribute('data-prompt');
    appendUserMessage(promptText);
    processAgentResponse(promptText);
  };
});

// Chat Send Button & Input Enter Key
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
  if (e.key === 'Enter') {
    handleChatSubmit();
  }
};

// ==========================================
// 7. GitHub Login & Actions simulation
// ==========================================

githubAuthBtn.onclick = () => {
  if (isGithubLoggedIn) {
    // Logout
    if (confirm('Github 계정 연동을 해제하시겠습니까?')) {
      isGithubLoggedIn = false;
      githubAuthText.innerText = 'Github Log In';
      githubAuthBtn.classList.remove('logged-in');
      addTerminalLog('warning', 'Github authorization status revoked.');
    }
  } else {
    // Open Modal
    githubModal.classList.add('active');
  }
};

modalCancelBtn.onclick = () => {
  githubModal.classList.remove('active');
};

modalLoginBtn.onclick = () => {
  isGithubLoggedIn = true;
  githubModal.classList.remove('active');
  githubAuthText.innerText = 'Connected: jeong-guyoung';
  githubAuthBtn.classList.add('logged-in');
  
  addTerminalLog('success', 'Github credentials validated. Repository synced: PhyAIMat/main.');
  addTerminalLog('info', 'Pull request templates & Actions runners linked.');
  
  // Trigger Github Actions mock compile build!
  triggerGithubActionsCompile();
};

function triggerGithubActionsCompile() {
  setTimeout(() => {
    // Show top indicator overlay
    ghaRunner.classList.add('active');
    
    // Log in Terminal/GHA log panel
    const compileLogs = [
      { type: 'command', text: 'git push origin main' },
      { type: 'info', text: 'GitHub Actions: Workflow "PhyAIMat Windows Executable Compile" triggered.' },
      { type: 'info', text: 'GitHub Actions: Running setup-msbuild step...' },
      { type: 'info', text: 'GitHub Actions: Compiling source C++/C# codes to target binary...' },
      { type: 'info', text: 'GitHub Actions: Linking Isaac Sim core runtime statically...' },
      { type: 'success', text: 'GitHub Actions: Built executable successfully: builds/bin/robot_controller.exe' },
      { type: 'success', text: 'GitHub Actions: Release published back to repository.' }
    ];
    
    // Log stream simulation
    let i = 0;
    const interval = setInterval(() => {
      const log = compileLogs[i];
      
      // Push to GHA logs list
      logs.gha.push(log);
      if (logs.gha.length > 50) logs.gha.shift();
      if (currentConsoleTab === 'gha') {
        renderLogs('gha');
      }
      
      // Also add critical successes/errors to terminal console
      if (log.type === 'success' || log.type === 'command') {
        addTerminalLog(log.type, log.text.replace('GitHub Actions: ', ''));
      }
      
      i++;
      if (i >= compileLogs.length) {
        clearInterval(interval);
        setTimeout(() => {
          ghaRunner.classList.remove('active');
          appendAgentMessage("GitHub Actions를 통하여 로봇 제어 컨트롤러 <code>robot_controller.exe</code>의 컴파일이 성공적으로 종료되어 원격 저장소 배포가 마쳤습니다!");
        }, 1500);
      }
    }, 800);
    
  }, 1000);
}

// Initializer
function init() {
  resizeCanvas();
  updateSliders();
  setupFileTreeListeners();
  
  // Initial draw
  requestAnimationFrame(drawSimulation);
  
  addTerminalLog('info', 'PhyAIMat Environment fully loaded.');
}

window.onload = init;
