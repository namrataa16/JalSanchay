// ========================================
// JalSanchay 3D Visualization System
// ========================================

class RTRWH3DVisualization {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.systemObjects = [];
        this.animations = [];
        this.isAnimating = false;
        
        this.init();
    }

    init() {
        if (!this.container) {
            console.error('Visualization container not found');
            return;
        }

        // Check if Three.js is available
        if (typeof THREE === 'undefined') {
            this.showThreeJSError();
            return;
        }

        try {
            this.createScene();
            this.createCamera();
            this.createRenderer();
            this.createControls();
            this.createLighting();
            this.createEnvironment();
            
            this.animate();
            window.addEventListener('resize', () => this.onWindowResize());
        } catch (error) {
            console.error('3D Visualization initialization failed:', error);
            this.showThreeJSError();
        }
    }

    createScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
        this.scene.fog = new THREE.Fog(0x87CEEB, 50, 200);
    }

    createCamera() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.set(15, 10, 15);
        this.camera.lookAt(0, 0, 0);
    }

    createRenderer() {
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.25;
        
        // Clear loading indicator
        const loading = this.container.querySelector('.loading-viz');
        if (loading) {
            loading.remove();
        }
        
        this.container.appendChild(this.renderer.domElement);
    }

    createControls() {
        // Using basic mouse controls since OrbitControls might not be available
        let isMouseDown = false;
        let mouseX = 0;
        let mouseY = 0;
        let targetRotationX = 0;
        let targetRotationY = 0;
        let rotationX = 0;
        let rotationY = 0;

        this.renderer.domElement.addEventListener('mousedown', (e) => {
            isMouseDown = true;
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        this.renderer.domElement.addEventListener('mousemove', (e) => {
            if (!isMouseDown) return;
            
            const deltaX = e.clientX - mouseX;
            const deltaY = e.clientY - mouseY;
            
            targetRotationX += deltaY * 0.01;
            targetRotationY += deltaX * 0.01;
            
            // Limit vertical rotation
            targetRotationX = Math.max(-Math.PI/2, Math.min(Math.PI/2, targetRotationX));
            
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        this.renderer.domElement.addEventListener('mouseup', () => {
            isMouseDown = false;
        });

        this.renderer.domElement.addEventListener('wheel', (e) => {
            const zoom = e.deltaY * 0.001;
            this.camera.position.multiplyScalar(1 + zoom);
            this.camera.position.clampLength(5, 50);
        });

        // Animation loop for smooth rotation
        const updateRotation = () => {
            rotationX += (targetRotationX - rotationX) * 0.05;
            rotationY += (targetRotationY - rotationY) * 0.05;
            
            const radius = this.camera.position.length();
            this.camera.position.x = radius * Math.sin(rotationY) * Math.cos(rotationX);
            this.camera.position.y = radius * Math.sin(rotationX);
            this.camera.position.z = radius * Math.cos(rotationY) * Math.cos(rotationX);
            this.camera.lookAt(0, 0, 0);
            
            requestAnimationFrame(updateRotation);
        };
        updateRotation();
    }

    createLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
        this.scene.add(ambientLight);

        // Main sun light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 50;
        directionalLight.shadow.camera.left = -20;
        directionalLight.shadow.camera.right = 20;
        directionalLight.shadow.camera.top = 20;
        directionalLight.shadow.camera.bottom = -20;
        this.scene.add(directionalLight);

        // Fill light
        const fillLight = new THREE.DirectionalLight(0x87CEEB, 0.3);
        fillLight.position.set(-10, -10, -5);
        this.scene.add(fillLight);
    }

    createEnvironment() {
        // Ground plane
        const groundGeometry = new THREE.PlaneGeometry(50, 50);
        const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x90EE90 });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Simple building outline
        const buildingGeometry = new THREE.BoxGeometry(8, 4, 6);
        const buildingMaterial = new THREE.MeshLambertMaterial({ 
            color: 0xD2B48C,
            transparent: true,
            opacity: 0.8
        });
        const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
        building.position.set(0, 2, 0);
        building.castShadow = true;
        building.receiveShadow = true;
        this.scene.add(building);

        // Roof
        const roofGeometry = new THREE.BoxGeometry(8.5, 0.2, 6.5);
        const roofMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
        const roof = new THREE.Mesh(roofGeometry, roofMaterial);
        roof.position.set(0, 4.1, 0);
        roof.castShadow = true;
        roof.receiveShadow = true;
        this.scene.add(roof);
        
        this.building = building;
        this.roof = roof;
    }

    visualizeSystem(assessment) {
        // Clear existing system
        this.clearSystem();
        
        const system = assessment.optimalSystem;
        const storage = assessment.storageRequirements;
        const potential = assessment.harvestingPotential;
        
        // Create system based on type
        switch(system.type) {
            case 'storage':
                this.createStorageSystem(storage, potential);
                break;
            case 'recharge':
                this.createRechargeSystem(assessment);
                break;
            case 'hybrid':
                this.createHybridSystem(storage, assessment);
                break;
            default:
                this.createBasicSystem();
        }
        
        // Add collection system (gutters, pipes)
        this.createCollectionSystem();
        
        // Update component list
        this.updateComponentList(system.components);
        
        // Start rain animation if enabled
        if (this.isAnimating) {
            this.startRainAnimation();
        }
    }

    createStorageSystem(storage, potential) {
        // Calculate tank size based on storage requirements
        const tankVolume = storage.recommended;
        const tankRadius = Math.max(1, Math.min(3, Math.cbrt(tankVolume / 3000))); // Scale appropriately
        const tankHeight = Math.max(1.5, Math.min(4, tankVolume / (Math.PI * tankRadius * tankRadius * 1000)));
        
        // Storage tank
        const tankGeometry = new THREE.CylinderGeometry(tankRadius, tankRadius, tankHeight, 16);
        const tankMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x4169E1,
            transparent: true,
            opacity: 0.7
        });
        const tank = new THREE.Mesh(tankGeometry, tankMaterial);
        tank.position.set(-6, tankHeight/2, 3);
        tank.castShadow = true;
        tank.receiveShadow = true;
        this.scene.add(tank);
        this.systemObjects.push(tank);
        
        // Water inside tank
        const waterGeometry = new THREE.CylinderGeometry(
            tankRadius * 0.9, tankRadius * 0.9, tankHeight * 0.8, 16
        );
        const waterMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x0077BE,
            transparent: true,
            opacity: 0.6
        });
        const water = new THREE.Mesh(waterGeometry, waterMaterial);
        water.position.copy(tank.position);
        water.position.y -= tankHeight * 0.1;
        this.scene.add(water);
        this.systemObjects.push(water);
        
        // Tank label
        this.addLabel(tank.position.x, tank.position.y + tankHeight/2 + 1, tank.position.z, 
                     `Storage Tank\n${Math.round(tankVolume/1000)}K Liters`);
        
        // Pump system
        const pumpGeometry = new THREE.BoxGeometry(0.5, 0.3, 0.3);
        const pumpMaterial = new THREE.MeshLambertMaterial({ color: 0xFF6347 });
        const pump = new THREE.Mesh(pumpGeometry, pumpMaterial);
        pump.position.set(tank.position.x + tankRadius + 0.5, 0.15, tank.position.z);
        pump.castShadow = true;
        this.scene.add(pump);
        this.systemObjects.push(pump);
        
        // Distribution pipes
        this.createPipeNetwork(tank.position, this.building.position);
    }

    createRechargeSystem(assessment) {
        const soilData = assessment.propertyData.soilType;
        
        // Recharge well
        const wellGeometry = new THREE.CylinderGeometry(0.5, 0.5, 3, 8);
        const wellMaterial = new THREE.MeshLambertMaterial({ color: 0x696969 });
        const well = new THREE.Mesh(wellGeometry, wellMaterial);
        well.position.set(6, 1.5, 3);
        well.castShadow = true;
        this.scene.add(well);
        this.systemObjects.push(well);
        
        // Well cover
        const coverGeometry = new THREE.CylinderGeometry(0.7, 0.7, 0.1, 8);
        const coverMaterial = new THREE.MeshLambertMaterial({ color: 0x2F4F4F });
        const cover = new THREE.Mesh(coverGeometry, coverMaterial);
        cover.position.set(well.position.x, 3.05, well.position.z);
        this.scene.add(cover);
        this.systemObjects.push(cover);
        
        // Filtration chamber
        const filterGeometry = new THREE.BoxGeometry(1, 0.8, 1);
        const filterMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
        const filter = new THREE.Mesh(filterGeometry, filterMaterial);
        filter.position.set(well.position.x - 2, 0.4, well.position.z);
        filter.castShadow = true;
        this.scene.add(filter);
        this.systemObjects.push(filter);
        
        this.addLabel(well.position.x, well.position.y + 2, well.position.z, 'Recharge Well');
        this.addLabel(filter.position.x, filter.position.y + 1, filter.position.z, 'Pre-Filter');
    }

    createHybridSystem(storage, assessment) {
        // Create both storage and recharge components
        this.createStorageSystem(storage, assessment.harvestingPotential);
        this.createRechargeSystem(assessment);
        
        // Connect them with pipes
        const tankPos = new THREE.Vector3(-6, 2, 3);
        const wellPos = new THREE.Vector3(6, 2, 3);
        this.createPipeConnection(tankPos, wellPos, 0.1, 0x32CD32);
    }

    createBasicSystem() {
        // Simple collection system only
        const collectorGeometry = new THREE.BoxGeometry(2, 0.3, 2);
        const collectorMaterial = new THREE.MeshLambertMaterial({ color: 0x4169E1 });
        const collector = new THREE.Mesh(collectorGeometry, collectorMaterial);
        collector.position.set(0, 0.15, 6);
        collector.castShadow = true;
        this.scene.add(collector);
        this.systemObjects.push(collector);
        
        this.addLabel(collector.position.x, collector.position.y + 1, collector.position.z, 'Collection System');
    }

    createCollectionSystem() {
        // Roof gutters
        const gutterGeometry = new THREE.BoxGeometry(8.5, 0.1, 0.2);
        const gutterMaterial = new THREE.MeshLambertMaterial({ color: 0x808080 });
        
        // Front gutter
        const frontGutter = new THREE.Mesh(gutterGeometry, gutterMaterial);
        frontGutter.position.set(0, 4.2, 3.3);
        frontGutter.castShadow = true;
        this.scene.add(frontGutter);
        this.systemObjects.push(frontGutter);
        
        // Back gutter
        const backGutter = new THREE.Mesh(gutterGeometry, gutterMaterial);
        backGutter.position.set(0, 4.2, -3.3);
        backGutter.castShadow = true;
        this.scene.add(backGutter);
        this.systemObjects.push(backGutter);
        
        // Downpipes
        this.createDownpipe(-3.5, 4.2, 3.3);
        this.createDownpipe(3.5, 4.2, 3.3);
        this.createDownpipe(-3.5, 4.2, -3.3);
        this.createDownpipe(3.5, 4.2, -3.3);
    }

    createDownpipe(x, y, z) {
        const pipeGeometry = new THREE.CylinderGeometry(0.05, 0.05, y, 8);
        const pipeMaterial = new THREE.MeshLambertMaterial({ color: 0x696969 });
        const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
        pipe.position.set(x, y/2, z);
        pipe.castShadow = true;
        this.scene.add(pipe);
        this.systemObjects.push(pipe);
    }

    createPipeNetwork(from, to) {
        this.createPipeConnection(from, to, 0.08, 0x0000FF);
    }

    createPipeConnection(from, to, radius, color) {
        const direction = new THREE.Vector3().subVectors(to, from);
        const distance = direction.length();
        
        const pipeGeometry = new THREE.CylinderGeometry(radius, radius, distance, 8);
        const pipeMaterial = new THREE.MeshLambertMaterial({ color: color });
        const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
        
        // Position and orient pipe
        pipe.position.copy(from).add(direction.multiplyScalar(0.5));
        pipe.lookAt(to);
        pipe.rotateX(Math.PI / 2);
        
        pipe.castShadow = true;
        this.scene.add(pipe);
        this.systemObjects.push(pipe);
    }

    addLabel(x, y, z, text) {
        // Create a simple text sprite (simplified version)
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 128;
        
        context.fillStyle = 'rgba(255, 255, 255, 0.8)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.fillStyle = 'black';
        context.font = '16px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        const lines = text.split('\n');
        lines.forEach((line, index) => {
            context.fillText(line, canvas.width/2, (canvas.height/2) + (index - lines.length/2 + 0.5) * 20);
        });
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(x, y, z);
        sprite.scale.set(2, 1, 1);
        
        this.scene.add(sprite);
        this.systemObjects.push(sprite);
    }

    startRainAnimation() {
        if (this.rainSystem) {
            this.scene.remove(this.rainSystem);
        }
        
        const particleCount = 500;
        const particles = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const velocities = [];
        
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 30; // x
            positions[i * 3 + 1] = Math.random() * 20 + 10; // y
            positions[i * 3 + 2] = (Math.random() - 0.5) * 30; // z
            
            velocities.push({
                x: (Math.random() - 0.5) * 0.1,
                y: -Math.random() * 0.3 - 0.2,
                z: (Math.random() - 0.5) * 0.1
            });
        }
        
        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const rainMaterial = new THREE.PointsMaterial({
            color: 0x87CEEB,
            size: 0.05,
            transparent: true,
            opacity: 0.7
        });
        
        this.rainSystem = new THREE.Points(particles, rainMaterial);
        this.scene.add(this.rainSystem);
        
        // Animation function
        const animateRain = () => {
            if (!this.isAnimating) return;
            
            const positions = this.rainSystem.geometry.attributes.position.array;
            
            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                
                positions[i3] += velocities[i].x;
                positions[i3 + 1] += velocities[i].y;
                positions[i3 + 2] += velocities[i].z;
                
                // Reset particle if it goes below ground
                if (positions[i3 + 1] < 0) {
                    positions[i3] = (Math.random() - 0.5) * 30;
                    positions[i3 + 1] = Math.random() * 5 + 15;
                    positions[i3 + 2] = (Math.random() - 0.5) * 30;
                }
            }
            
            this.rainSystem.geometry.attributes.position.needsUpdate = true;
            
            requestAnimationFrame(animateRain);
        };
        
        animateRain();
    }

    stopRainAnimation() {
        this.isAnimating = false;
        if (this.rainSystem) {
            this.scene.remove(this.rainSystem);
            this.rainSystem = null;
        }
    }

    clearSystem() {
        this.systemObjects.forEach(obj => {
            this.scene.remove(obj);
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) obj.material.dispose();
        });
        this.systemObjects = [];
        
        this.stopRainAnimation();
    }

    updateComponentList(components) {
        const componentList = document.getElementById('componentList');
        if (!componentList) return;
        
        componentList.innerHTML = '';
        
        const colors = {
            'storage tank': '#4169E1',
            'recharge well': '#8B4513', 
            'first flush diverter': '#32CD32',
            'collection system': '#808080',
            'large storage tanks': '#4169E1',
            'pump system': '#FF6347',
            'filtration unit': '#32CD32',
            'pre-filter': '#8B4513',
            'gutter system': '#808080',
            'downpipes': '#696969'
        };
        
        // Handle both object and array formats
        if (Array.isArray(components)) {
            components.forEach(component => {
                const item = document.createElement('div');
                item.className = 'component-item';
                item.style.cssText = 'display: flex; align-items: center; padding: 0.5rem; margin-bottom: 0.5rem; background: var(--gray-50); border-radius: 0.25rem;';
                
                const colorKey = component.toLowerCase();
                const color = colors[colorKey] || '#666';
                
                item.innerHTML = `
                    <div style="width: 12px; height: 12px; border-radius: 50%; background-color: ${color}; margin-right: 0.5rem;"></div>
                    <span style="font-size: 0.875rem;">${component}</span>
                `;
                componentList.appendChild(item);
            });
        } else if (typeof components === 'object') {
            // Handle nested object structure
            Object.keys(components).forEach(category => {
                if (Array.isArray(components[category])) {
                    components[category].forEach(component => {
                        const item = document.createElement('div');
                        item.className = 'component-item';
                        item.style.cssText = 'display: flex; align-items: center; padding: 0.5rem; margin-bottom: 0.5rem; background: var(--gray-50); border-radius: 0.25rem;';
                        
                        item.innerHTML = `
                            <div style="width: 12px; height: 12px; border-radius: 50%; background-color: ${colors[category] || '#666'}; margin-right: 0.5rem;"></div>
                            <span style="font-size: 0.875rem;">${component}</span>
                        `;
                        componentList.appendChild(item);
                    });
                } else {
                    Object.keys(components[category]).forEach(component => {
                        if (components[category][component].required) {
                            const item = document.createElement('div');
                            item.className = 'component-item';
                            item.style.cssText = 'display: flex; align-items: center; padding: 0.5rem; margin-bottom: 0.5rem; background: var(--gray-50); border-radius: 0.25rem;';
                            
                            item.innerHTML = `
                                <div style="width: 12px; height: 12px; border-radius: 50%; background-color: ${colors[category] || '#666'}; margin-right: 0.5rem;"></div>
                                <span style="font-size: 0.875rem;">${component.charAt(0).toUpperCase() + component.slice(1)}</span>
                            `;
                            componentList.appendChild(item);
                        }
                    });
                }
            });
        }
        
        if (componentList.children.length === 0) {
            componentList.innerHTML = '<p style="color: var(--gray-500); font-style: italic; margin: 0;">No components to display</p>';
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        
        // Animate water if present
        this.systemObjects.forEach(obj => {
            if (obj.material && obj.material.color && obj.material.color.getHex() === 0x0077BE) {
                obj.rotation.y += 0.005;
            }
        });
        
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        if (!this.container) return;
        
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height);
    }

    // Public API methods
    resetCamera() {
        this.camera.position.set(15, 10, 15);
        this.camera.lookAt(0, 0, 0);
    }

    toggleWireframe() {
        this.systemObjects.forEach(obj => {
            if (obj.material && obj.material.wireframe !== undefined) {
                obj.material.wireframe = !obj.material.wireframe;
            }
        });
        
        // Toggle building wireframe too
        if (this.building.material) {
            this.building.material.wireframe = !this.building.material.wireframe;
        }
    }

    toggleAnimation() {
        this.isAnimating = !this.isAnimating;
        
        if (this.isAnimating) {
            this.startRainAnimation();
        } else {
            this.stopRainAnimation();
        }
        
        // Update button
        const btn = document.querySelector('.viz-btn:nth-child(3)');
        if (btn) {
            const icon = btn.querySelector('i');
            if (this.isAnimating) {
                icon.className = 'fas fa-pause';
                btn.innerHTML = btn.innerHTML.replace('Animate', 'Pause');
            } else {
                icon.className = 'fas fa-play';
                btn.innerHTML = btn.innerHTML.replace('Pause', 'Animate');
            }
        }
    }

    captureScreenshot() {
        // Render the scene
        this.renderer.render(this.scene, this.camera);
        
        // Create download link
        const link = document.createElement('a');
        link.download = `jalsanchay_system_${Date.now()}.png`;
        link.href = this.renderer.domElement.toDataURL();
        link.click();
        
        // Show notification
        if (window.JalSanchayAuth && window.JalSanchayAuth.showNotification) {
            window.JalSanchayAuth.showNotification('Screenshot saved successfully!', 'success');
        }
    }

    showThreeJSError() {
        if (this.container) {
            const loading = this.container.querySelector('.loading-viz');
            if (loading) loading.remove();
            
            this.container.innerHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--gray-600); text-align: center; padding: 2rem;">
                    <i class="fas fa-cube" style="font-size: 4rem; margin-bottom: 1rem; color: var(--primary-300);"></i>
                    <h3 style="color: var(--gray-700); margin-bottom: 1rem;">3D Preview</h3>
                    <p style="color: var(--gray-500); margin-bottom: 1rem;">Interactive 3D visualization will be displayed here after assessment completion.</p>
                    <div style="background: var(--primary-50); padding: 1rem; border-radius: 0.5rem; border: 1px solid var(--primary-200);">
                        <p style="font-size: 0.875rem; color: var(--primary-600; margin: 0;">
                            📊 Your system design will be shown in 3D<br>
                            🎮 Interactive controls for viewing<br>
                            📸 Screenshot and export options
                        </p>
                    </div>
                </div>
            `;
        }
    }

    dispose() {
        this.clearSystem();
        
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        window.removeEventListener('resize', this.onWindowResize);
    }
}

// Global functions for button controls
window.resetCamera = function() {
    if (window.rtrwhVisualization) {
        window.rtrwhVisualization.resetCamera();
    }
};

window.toggleWireframe = function() {
    if (window.rtrwhVisualization) {
        window.rtrwhVisualization.toggleWireframe();
    }
};

window.toggleAnimation = function() {
    if (window.rtrwhVisualization) {
        window.rtrwhVisualization.toggleAnimation();
    }
};

window.captureScreenshot = function() {
    if (window.rtrwhVisualization) {
        window.rtrwhVisualization.captureScreenshot();
    }
};

// Export for use in dashboard
window.RTRWH3DVisualization = RTRWH3DVisualization;