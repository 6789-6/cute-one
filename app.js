/**
 * 互动式3D粒子心形与排版系统核心引擎
 * 架构包含：Three.js 粒子渲染、数学参数建模、打字机队列系统
 */

// --- 全局配置与资产注入 ---
const PARTICLE_COUNT = 15000; // 高密度粒子云
const HEART_COLOR = 0xff3366; // 核心粉色调
const BASE_COLOR = 0x88ccff;  // 边缘星光蓝

// 替换原有星系主题的浪漫诗歌数组
const poemLines = [
    "在宇宙浩瀚的真空中，",
    "引力让光芒也为之弯曲，",
    "而我却寻得了一个星座，",
    "它正燃烧得耀眼而夺目。",
    "不是由古老的星尘与气体汇聚，",
    "而是由柔软且真挚的瞬间凝结。",
    "宇宙最终坍缩了它无尽的边界，",
    "将所有的广袤，重塑成了你。"
];

let scene, camera, renderer, particles, geometry;
let isAnimating = false;
let clockTime = 0;

// --- WebGL 环境初始化 ---
function initThreeJS() {
    const container = document.getElementById('canvas-container');
    
    scene = new THREE.Scene();
    // 添加指数级迷雾以增强纵深感和边缘融合
    scene.fog = new THREE.FogExp2(0x050505, 0.0012);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
    camera.position.z = 250;

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 性能限制：最高支持2倍屏
    container.appendChild(renderer.domElement);

    createParticleHeart();
    window.addEventListener('resize', onWindowResize, false);
}

// --- 基于参数方程的粒子生成算法 ---
function createParticleHeart() {
    geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    
    const colorHeart = new THREE.Color(HEART_COLOR);
    const colorBase = new THREE.Color(BASE_COLOR);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        // 生成随机参数 t (范围: 0 到 2π)
        const t = Math.PI - 2 * Math.PI * Math.random();
        
        // 代入二维心脏线（Cardioid）衍生方程
        let x = 16 * Math.pow(Math.sin(t), 3);
        let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        
        // 放大基础数学模型
        const scale = 4;
        x *= scale;
        y *= scale;

        // 注入体积化方差：将平面的心形曲线散射为云雾状的体积
        const r = 18 * Math.sqrt(Math.random()); 
        const theta = Math.random() * 2 * Math.PI;
        
        // 映射至 Float32Array
        const idx = i * 3;
        positions[idx]     = x + r * Math.cos(theta);
        positions[idx + 1] = y + r * Math.sin(theta);
        // z轴深度极化，产生前后错落感
        positions[idx + 2] = (Math.random() - 0.5) * 60; 

        // 颜色插值：核心区域更接近红色，外围偏向蓝色，增加视觉丰富度
        const mixRatio = Math.random() * 0.8 + 0.2;
        const mixedColor = colorBase.clone().lerp(colorHeart, mixRatio);
        colors[idx]     = mixedColor.r;
        colors[idx + 1] = mixedColor.g;
        colors[idx + 2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // 获取基于 Canvas 生成的柔和发光材质
    const sprite = createParticleTexture();

    const material = new THREE.PointsMaterial({
        size: 3.5,
        vertexColors: true,
        map: sprite,
        blending: THREE.AdditiveBlending, // 加法混合创造发光质感
        depthWrite: false, // 禁用深度写入以防止透明边缘出现黑边
        transparent: true,
        opacity: 0.8
    });

    particles = new THREE.Points(geometry, material);
    particles.position.y = -15; // 整体在视口中略微下移，达到视觉居中
    scene.add(particles);
}

// --- 动态生成径向渐变粒子纹理 ---
function createParticleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
    
    const texture = new THREE.Texture(canvas);
    texture.needsUpdate = true;
    return texture;
}

// 响应式处理
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- 渲染循环与运动学算法 ---
function animate() {
    requestAnimationFrame(animate);
    if (!isAnimating) return;

    clockTime += 0.015;

    // 1. 全局平滑自转：使内部体积得以展现
    particles.rotation.y += 0.0025;
    particles.rotation.z = Math.sin(clockTime * 0.4) * 0.08;

    // 2. 心跳节律模型：通过高次幂的正弦函数构造锐利尖峰
    const beat = Math.pow(Math.abs(Math.sin(clockTime * 2.5)), 40);
    const scale = 1.0 + beat * 0.12; // 静息态 1.0，峰值态 1.12
    particles.scale.set(scale, scale, scale);

    renderer.render(scene, camera);
}

// --- 打字机排版引擎逻辑 ---
let lineIndex = 0;
let charIndex = 0;
let isDeleting = false;
const TYPE_SPEED = 70;
const DELETE_SPEED = 35;
const PAUSE_DELAY = 2500; // 每行诗句停留时间

function typeWriter() {
    const target = document.getElementById('typewriter-text');
    const currentLine = poemLines[lineIndex];

    if (isDeleting) {
        target.innerHTML = currentLine.substring(0, charIndex - 1);
        charIndex--;
    } else {
        target.innerHTML = currentLine.substring(0, charIndex + 1);
        charIndex++;
    }

    let timeoutSpeed = isDeleting? DELETE_SPEED : TYPE_SPEED;

    // 引入基于 Math.random() 的时间抖动，模拟真实人类打字的停顿感
    if (!isDeleting) timeoutSpeed += Math.random() * 50;

    // 状态机流转控制
    if (!isDeleting && charIndex === currentLine.length) {
        // 完成一行，进入停顿态
        timeoutSpeed = PAUSE_DELAY;
        isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
        // 彻底删除，切入下一行
        isDeleting = false;
        lineIndex = (lineIndex + 1) % poemLines.length; // 环形队列取模，实现无限循环
        timeoutSpeed = 600; 
    }

    setTimeout(typeWriter, timeoutSpeed);
}

// --- 系统启动与交互引导 ---
document.getElementById('start-btn').addEventListener('click', () => {
    // 渐隐覆盖层
    const overlay = document.getElementById('start-overlay');
    overlay.style.opacity = '0';
    setTimeout(() => overlay.style.display = 'none', 1500);

    // 唤起拟玻璃态 UI 面板
    document.getElementById('poem-container').style.opacity = '1';

    // 初始化渲染引擎
    initThreeJS();
    isAnimating = true;
    animate();
    
    // (可选) 触发音频子系统 - 若有音频文件
    // const bgm = new Audio('romantic-piano.mp3');
    // bgm.loop = true;
    // bgm.play();

    // 延时启动排版引擎，营造空间沉浸前的留白感
    setTimeout(typeWriter, 1800);
});