// Advanced 5D Neutron Star Visualization System - Fixed Version
// Multi-dimensional physics-based simulation with real-time analysis

class NeutronStarVisualization {
    constructor() {
        // Core neutron star parameters
        this.physics = {
            constants: {
                c: 299792458,           // Speed of light (m/s)
                G: 6.67430e-11,         // Gravitational constant
                M_sun: 1.989e30,        // Solar mass (kg)
                R_sun: 695700000,       // Solar radius (m)
                mu_0: 4 * Math.PI * 1e-7 // Permeability of free space
            },
            neutronStar: {
                mass: 1.4,              // Solar masses
                radius: 11,             // km
                magneticField: 1e12,    // Gauss
                rotationPeriod: 0.5,    // seconds
                surfaceTemp: 1e6,       // Kelvin
                jetIntensity: 0.8,
                magneticTilt: 15        // degrees between magnetic and rotation axis
            },
            derived: {}
        };

        // Neutron star presets from provided data
        this.presets = {
            standard: {
                name: "Standard Pulsar",
                mass: 1.4,
                radius: 11,
                magneticField: 1e12,
                rotationPeriod: 0.5,
                surfaceTemp: 1e6,
                jetIntensity: 0.8
            },
            magnetar: {
                name: "Magnetar",
                mass: 1.5,
                radius: 12,
                magneticField: 1e14,
                rotationPeriod: 5,
                surfaceTemp: 1e7,
                jetIntensity: 0.9
            },
            millisecond: {
                name: "Millisecond Pulsar",
                mass: 1.4,
                radius: 10,
                magneticField: 1e8,
                rotationPeriod: 0.0015,
                surfaceTemp: 5e5,
                jetIntensity: 0.6
            },
            accreting: {
                name: "Accreting Pulsar",
                mass: 1.8,
                radius: 11,
                magneticField: 5e11,
                rotationPeriod: 1,
                surfaceTemp: 2e6,
                jetIntensity: 1.0
            }
        };

        // Visualization components
        this.scenes = {};
        this.cameras = {};
        this.renderers = {};
        this.charts = {};
        
        // 3D Objects
        this.neutronStar = null;
        this.magneticFieldLines = [];
        this.jets = [];
        this.accretionDisk = null;
        this.pulsarBeams = [];
        this.backgroundStars = null;
        this.surfaceHotspots = null;
        
        // Animation state
        this.clock = new THREE.Clock();
        this.isPlaying = true;
        this.timeScale = 1.0;
        this.rotationPhase = 0;
        this.pulseNumber = 0;
        
        // Physics effects toggles
        this.effects = {
            magneticField: true,
            jets: true,
            accretion: true,
            pulsarBeams: true,
            gravitationalLensing: true
        };

        // Mode state
        this.educationalMode = true;
        
        // Performance tracking
        this.stats = {
            fps: 0,
            frameCount: 0,
            lastTime: 0,
            particleCount: 15240,
            fieldLineCount: 248
        };

        // Parameter space data for parallel coordinates
        this.parameterData = [];
        
        // Initialize the application
        this.init();
    }

    init() {
        console.log('Initializing Neutron Star Visualization...');
        this.setupLoadingSequence();
        this.calculateDerivedParameters();
        this.initializeViewports();
        this.setupControls();
        this.bindEvents();
        this.startAnimation();
        
        // Initialize charts after DOM is ready
        setTimeout(() => {
            this.initializeCharts();
            this.initializeParameterSpace();
        }, 500);
        
        // Finish loading
        setTimeout(() => this.finishLoading(), 2500);
    }

    setupLoadingSequence() {
        const steps = [
            { id: 'step1', delay: 200, progress: 20 },
            { id: 'step2', delay: 500, progress: 40 },
            { id: 'step3', delay: 800, progress: 60 },
            { id: 'step4', delay: 1200, progress: 80 },
            { id: 'step5', delay: 1600, progress: 100 }
        ];

        let totalProgress = 0;
        steps.forEach((step, index) => {
            setTimeout(() => {
                // Complete previous step
                if (index > 0) {
                    const prevStep = document.getElementById(steps[index - 1].id);
                    if (prevStep) {
                        prevStep.classList.remove('active');
                        prevStep.classList.add('completed');
                        prevStep.innerHTML = prevStep.innerHTML.replace('⟳', '✓');
                    }
                }

                // Activate current step
                const currentStep = document.getElementById(step.id);
                if (currentStep) {
                    currentStep.classList.add('active');
                }

                // Update progress bar
                const progressBar = document.getElementById('loadingProgress');
                if (progressBar) {
                    totalProgress = step.progress;
                    progressBar.style.width = totalProgress + '%';
                }
            }, step.delay);
        });
    }

    calculateDerivedParameters() {
        const ns = this.physics.neutronStar;
        const c = this.physics.constants;
        
        // Calculate derived quantities
        this.physics.derived = {
            schwarzschildRadius: 2.95 * ns.mass, // km
            surfaceGravity: c.G * ns.mass * c.M_sun / Math.pow(ns.radius * 1000, 2), // m/s^2
            magneticDipole: ns.magneticField * Math.pow(ns.radius * 1e5, 3), // G*cm^3
            lightCylinder: (ns.rotationPeriod * c.c) / (2 * Math.PI) / 1000, // km
            corotationRadius: Math.pow(c.G * ns.mass * c.M_sun * Math.pow(ns.rotationPeriod, 2) / (4 * Math.PI * Math.PI), 1/3) / 1000, // km
            spindownLuminosity: (2 * Math.pow(ns.magneticField, 2) * Math.pow(ns.radius * 1e5, 6) * Math.pow(Math.sin(ns.magneticTilt * Math.PI / 180), 2)) / (3 * Math.pow(c.c, 3) * Math.pow(ns.rotationPeriod, 4)) // erg/s
        };
    }

    initializeViewports() {
        console.log('Setting up viewports...');
        
        // Main 3D neutron star viewport
        this.setupMainViewport();
        
        // Magnetic field topology viewport  
        this.setupMagneticViewport();
        
        // Surface temperature map viewport
        this.setupSurfaceViewport();
    }

    setupMainViewport() {
        const container = document.getElementById('mainCanvas');
        if (!container) {
            console.error('Main canvas container not found');
            return;
        }

        console.log('Setting up main viewport...');

        // Scene setup
        this.scenes.main = new THREE.Scene();
        this.scenes.main.background = new THREE.Color(0x000510);

        // Camera
        this.cameras.main = new THREE.PerspectiveCamera(
            50,
            container.clientWidth / container.clientHeight,
            0.1,
            2000
        );
        this.cameras.main.position.set(80, 30, 80);
        this.cameras.main.lookAt(0, 0, 0);

        // Renderer
        this.renderers.main = new THREE.WebGLRenderer({ 
            antialias: true,
            powerPreference: 'high-performance',
            alpha: true
        });
        this.renderers.main.setSize(container.clientWidth, container.clientHeight);
        this.renderers.main.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderers.main.shadowMap.enabled = true;
        this.renderers.main.shadowMap.type = THREE.PCFSoftShadowMap;
        
        container.innerHTML = '';
        container.appendChild(this.renderers.main.domElement);

        // Create neutron star components
        this.createNeutronStar();
        this.createMagneticField();
        this.createJets();
        this.createAccretionDisk();
        this.createPulsarBeams();
        this.createBackgroundStars();
        
        // Lighting
        this.setupLighting();

        // Mouse controls
        this.setupMouseControls(container, this.cameras.main);

        console.log('Main viewport setup complete');
    }

    setupMagneticViewport() {
        const container = document.getElementById('magneticCanvas');
        if (!container) return;

        console.log('Setting up magnetic field viewport...');

        this.scenes.magnetic = new THREE.Scene();
        this.scenes.magnetic.background = new THREE.Color(0x000510);
        
        this.cameras.magnetic = new THREE.PerspectiveCamera(
            60,
            container.clientWidth / container.clientHeight,
            0.1,
            500
        );
        this.cameras.magnetic.position.set(0, 0, 80);

        this.renderers.magnetic = new THREE.WebGLRenderer({ antialias: true });
        this.renderers.magnetic.setSize(container.clientWidth, container.clientHeight);
        
        container.innerHTML = '';
        container.appendChild(this.renderers.magnetic.domElement);

        this.createMagneticTopology();
    }

    setupSurfaceViewport() {
        const container = document.getElementById('surfaceCanvas');
        if (!container) return;

        console.log('Setting up surface viewport...');

        this.scenes.surface = new THREE.Scene();
        this.scenes.surface.background = new THREE.Color(0x000510);
        
        this.cameras.surface = new THREE.OrthographicCamera(-50, 50, 25, -25, 0.1, 100);
        this.cameras.surface.position.set(0, 0, 10);

        this.renderers.surface = new THREE.WebGLRenderer({ antialias: true });
        this.renderers.surface.setSize(container.clientWidth, container.clientHeight);
        
        container.innerHTML = '';
        container.appendChild(this.renderers.surface.domElement);

        this.createSurfaceMap();
    }

    createNeutronStar() {
        console.log('Creating neutron star...');
        
        const radius = this.physics.neutronStar.radius * 0.5; // Scaled for visualization
        
        // Neutron star core
        const coreGeometry = new THREE.SphereGeometry(radius, 64, 64);
        const coreMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x6699ff,
            emissive: 0x001144,
            shininess: 100
        });
        
        this.neutronStar = new THREE.Mesh(coreGeometry, coreMaterial);
        this.neutronStar.castShadow = true;
        this.neutronStar.receiveShadow = true;
        this.scenes.main.add(this.neutronStar);

        // Crust with fracture patterns
        const crustGeometry = new THREE.SphereGeometry(radius * 1.02, 64, 64);
        const crustMaterial = new THREE.MeshPhongMaterial({
            color: 0x4477aa,
            transparent: true,
            opacity: 0.8,
            emissive: 0x000022
        });
        
        const crust = new THREE.Mesh(crustGeometry, crustMaterial);
        this.neutronStar.add(crust);

        // Surface hotspots
        this.createSurfaceHotspots();

        console.log('Neutron star created');
    }

    createSurfaceHotspots() {
        const hotspotsGroup = new THREE.Group();
        const ns = this.physics.neutronStar;
        const radius = ns.radius * 0.51;
        
        // Create hotspots at magnetic poles
        for (let pole = 0; pole < 2; pole++) {
            const hotspotGeometry = new THREE.SphereGeometry(2, 16, 16);
            const hotspotMaterial = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.9
            });
            
            const hotspot = new THREE.Mesh(hotspotGeometry, hotspotMaterial);
            const angle = pole * Math.PI + ns.magneticTilt * Math.PI / 180;
            hotspot.position.set(
                radius * Math.sin(angle) * 0.3,
                radius * Math.cos(angle),
                radius * Math.sin(angle) * 0.7
            );
            
            hotspotsGroup.add(hotspot);
        }
        
        this.neutronStar.add(hotspotsGroup);
        this.surfaceHotspots = hotspotsGroup;
    }

    createMagneticField() {
        console.log('Creating magnetic field...');
        
        const fieldGroup = new THREE.Group();
        const ns = this.physics.neutronStar;
        const radius = ns.radius * 0.5;
        
        // Create dipolar magnetic field lines
        const numLines = 24;
        const fieldMaterial = new THREE.LineBasicMaterial({
            color: 0x00bfff,
            transparent: true,
            opacity: 0.7
        });
        
        for (let i = 0; i < numLines; i++) {
            const phi = (i / numLines) * Math.PI * 2;
            const points = [];
            
            // Generate dipole field line
            for (let j = 0; j <= 50; j++) {
                const theta = (j / 50) * Math.PI;
                const r = radius * 4 * Math.sin(theta) * Math.sin(theta);
                
                if (r > radius) {
                    const x = r * Math.sin(theta) * Math.cos(phi);
                    const y = r * Math.cos(theta);
                    const z = r * Math.sin(theta) * Math.sin(phi);
                    points.push(new THREE.Vector3(x, y, z));
                }
            }
            
            if (points.length > 1) {
                const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
                const fieldLine = new THREE.Line(lineGeometry, fieldMaterial);
                fieldGroup.add(fieldLine);
            }
        }
        
        this.magneticFieldLines = fieldGroup;
        this.scenes.main.add(fieldGroup);
        this.stats.fieldLineCount = numLines;

        console.log('Magnetic field created');
    }

    createJets() {
        console.log('Creating relativistic jets...');
        
        this.jets = [];
        const ns = this.physics.neutronStar;
        
        // Create jets along magnetic axis
        for (let pole = -1; pole <= 1; pole += 2) {
            const jetGroup = new THREE.Group();
            
            // Jet cone geometry
            const coneGeometry = new THREE.ConeGeometry(8, 120, 12, 1, true);
            const coneMaterial = new THREE.MeshLambertMaterial({
                color: 0xff00ff,
                transparent: true,
                opacity: 0.4,
                side: THREE.DoubleSide
            });
            
            const jetCone = new THREE.Mesh(coneGeometry, coneMaterial);
            jetCone.position.y = pole * 70;
            jetCone.rotation.x = pole > 0 ? 0 : Math.PI;
            
            // Particle system for jet dynamics
            const particleCount = 1000;
            const particleGeometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const colors = new Float32Array(particleCount * 3);
            const velocities = new Float32Array(particleCount * 3);
            
            for (let i = 0; i < particleCount; i++) {
                const jetRadius = Math.random() * 6 + 1;
                const jetHeight = Math.random() * 110 + 15;
                const angle = Math.random() * Math.PI * 2;
                
                positions[i * 3] = Math.cos(angle) * jetRadius;
                positions[i * 3 + 1] = pole * jetHeight;
                positions[i * 3 + 2] = Math.sin(angle) * jetRadius;
                
                // Color gradient from white (core) to magenta (edge)
                const radialFactor = jetRadius / 7;
                colors[i * 3] = 1.0 - radialFactor * 0.3;
                colors[i * 3 + 1] = 0.2 + radialFactor * 0.3;
                colors[i * 3 + 2] = 1.0;
                
                // Velocity for animation
                velocities[i * 3] = 0;
                velocities[i * 3 + 1] = pole * (0.8 + Math.random() * 0.4);
                velocities[i * 3 + 2] = 0;
            }
            
            particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            
            const particleMaterial = new THREE.PointsMaterial({
                size: 1.5,
                transparent: true,
                opacity: 0.8,
                vertexColors: true,
                blending: THREE.AdditiveBlending
            });
            
            const jetParticles = new THREE.Points(particleGeometry, particleMaterial);
            jetParticles.userData = { velocities: velocities, pole: pole };
            
            jetGroup.add(jetCone);
            jetGroup.add(jetParticles);
            jetGroup.rotation.z = ns.magneticTilt * Math.PI / 180;
            
            this.jets.push(jetGroup);
            this.scenes.main.add(jetGroup);
        }

        console.log('Jets created');
    }

    createAccretionDisk() {
        console.log('Creating accretion disk...');
        
        const diskGroup = new THREE.Group();
        const ns = this.physics.neutronStar;
        const innerRadius = ns.radius * 2;
        const outerRadius = ns.radius * 8;
        
        // Disk rings with temperature gradient
        const rings = [
            { inner: innerRadius, outer: innerRadius * 1.8, color: 0xffffff, opacity: 0.7 },
            { inner: innerRadius * 1.8, outer: innerRadius * 3, color: 0xffaa44, opacity: 0.5 },
            { inner: innerRadius * 3, outer: outerRadius, color: 0xff6644, opacity: 0.3 }
        ];
        
        rings.forEach(ring => {
            const ringGeometry = new THREE.RingGeometry(ring.inner, ring.outer, 64, 8);
            const ringMaterial = new THREE.MeshLambertMaterial({
                color: ring.color,
                transparent: true,
                opacity: ring.opacity,
                side: THREE.DoubleSide
            });
            
            const diskRing = new THREE.Mesh(ringGeometry, ringMaterial);
            diskRing.rotation.x = -Math.PI / 2;
            diskGroup.add(diskRing);
        });
        
        // Disk particles for dynamics
        const particleCount = 4000;
        const particleGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const velocities = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            const radius = innerRadius + Math.random() * (outerRadius - innerRadius);
            const angle = Math.random() * Math.PI * 2;
            const height = (Math.random() - 0.5) * 3;
            
            positions[i * 3] = Math.cos(angle) * radius;
            positions[i * 3 + 1] = height;
            positions[i * 3 + 2] = Math.sin(angle) * radius;
            
            // Temperature-based coloring
            const temp = 1 - (radius - innerRadius) / (outerRadius - innerRadius);
            colors[i * 3] = Math.min(1, temp * 1.5);
            colors[i * 3 + 1] = Math.min(1, temp * 0.8 + 0.3);
            colors[i * 3 + 2] = Math.min(1, temp * 0.4 + 0.4);
            
            // Keplerian velocity
            const orbitalSpeed = Math.sqrt(1 / radius) * 0.05;
            velocities[i * 3] = -Math.sin(angle) * orbitalSpeed;
            velocities[i * 3 + 1] = 0;
            velocities[i * 3 + 2] = Math.cos(angle) * orbitalSpeed;
        }
        
        particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        
        const particleMaterial = new THREE.PointsMaterial({
            size: 0.8,
            transparent: true,
            opacity: 0.8,
            vertexColors: true,
            blending: THREE.AdditiveBlending
        });
        
        const diskParticles = new THREE.Points(particleGeometry, particleMaterial);
        diskParticles.userData = { velocities: velocities };
        
        diskGroup.add(diskParticles);
        this.accretionDisk = diskGroup;
        this.scenes.main.add(diskGroup);
        
        this.stats.particleCount += particleCount;

        console.log('Accretion disk created');
    }

    createPulsarBeams() {
        console.log('Creating pulsar beams...');
        
        this.pulsarBeams = [];
        const ns = this.physics.neutronStar;
        
        // Two lighthouse beams offset from rotation axis
        for (let beam = 0; beam < 2; beam++) {
            const beamGroup = new THREE.Group();
            
            // Beam cone
            const beamGeometry = new THREE.ConeGeometry(15, 200, 16, 1, true);
            const beamMaterial = new THREE.MeshBasicMaterial({
                color: 0x00ffff,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });
            
            const beamCone = new THREE.Mesh(beamGeometry, beamMaterial);
            beamCone.position.y = 110;
            
            // Beam particles
            const particleCount = 600;
            const particleGeometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const colors = new Float32Array(particleCount * 3);
            
            for (let i = 0; i < particleCount; i++) {
                const distance = Math.random() * 180 + 20;
                const spread = (distance / 200) * 12;
                const angle = Math.random() * Math.PI * 2;
                
                positions[i * 3] = Math.cos(angle) * spread;
                positions[i * 3 + 1] = distance;
                positions[i * 3 + 2] = Math.sin(angle) * spread;
                
                const intensity = 1 - distance / 200;
                colors[i * 3] = 0.3 + intensity * 0.7;
                colors[i * 3 + 1] = 1.0;
                colors[i * 3 + 2] = 1.0;
            }
            
            particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            
            const particleMaterial = new THREE.PointsMaterial({
                size: 2.0,
                transparent: true,
                opacity: 0.9,
                vertexColors: true,
                blending: THREE.AdditiveBlending
            });
            
            const beamParticles = new THREE.Points(particleGeometry, particleMaterial);
            
            beamGroup.add(beamCone);
            beamGroup.add(beamParticles);
            
            // Position beams at magnetic pole positions
            const beamAngle = beam * Math.PI + ns.magneticTilt * Math.PI / 180;
            beamGroup.rotation.z = beamAngle;
            beamGroup.rotation.x = Math.PI / 6; // Slight inclination
            
            this.pulsarBeams.push(beamGroup);
            this.scenes.main.add(beamGroup);
        }

        console.log('Pulsar beams created');
    }

    createBackgroundStars() {
        console.log('Creating background stars...');
        
        const starCount = 2500;
        const starGeometry = new THREE.BufferGeometry();
        const starPositions = new Float32Array(starCount * 3);
        const starColors = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount; i++) {
            const radius = 800 + Math.random() * 600;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            starPositions[i * 3 + 2] = radius * Math.cos(phi);
            
            // Stellar classification colors
            const temp = Math.random();
            if (temp < 0.3) {
                // Red dwarf
                starColors[i * 3] = 1.0;
                starColors[i * 3 + 1] = 0.3;
                starColors[i * 3 + 2] = 0.1;
            } else if (temp < 0.7) {
                // Sun-like
                starColors[i * 3] = 1.0;
                starColors[i * 3 + 1] = 1.0;
                starColors[i * 3 + 2] = 0.7;
            } else {
                // Blue giant
                starColors[i * 3] = 0.7;
                starColors[i * 3 + 1] = 0.8;
                starColors[i * 3 + 2] = 1.0;
            }
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
        
        const starMaterial = new THREE.PointsMaterial({
            size: 3.0,
            transparent: true,
            opacity: 0.8,
            vertexColors: true
        });
        
        this.backgroundStars = new THREE.Points(starGeometry, starMaterial);
        this.scenes.main.add(this.backgroundStars);

        console.log('Background stars created');
    }

    createMagneticTopology() {
        console.log('Creating magnetic field topology...');
        
        // 3D magnetic field visualization
        const fieldGroup = new THREE.Group();
        
        // Create detailed field line grid
        const gridResolution = 16;
        for (let i = 0; i < gridResolution; i++) {
            for (let j = 0; j < gridResolution; j++) {
                const points = [];
                const theta = (i / gridResolution) * Math.PI;
                const phi = (j / gridResolution) * Math.PI * 2;
                
                // Generate field line from surface outward
                let r = 6;
                for (let step = 0; step < 40 && r < 60; step++) {
                    const fieldR = 6 * 6 * 6 / (r * r); // Dipole field strength
                    
                    const x = r * Math.sin(theta) * Math.cos(phi);
                    const y = r * Math.cos(theta);
                    const z = r * Math.sin(theta) * Math.sin(phi);
                    
                    points.push(new THREE.Vector3(x, y, z));
                    
                    // Follow field line
                    r += fieldR * 0.5;
                    
                    if (points.length > 30) break;
                }
                
                if (points.length > 5) {
                    const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
                    const lineMaterial = new THREE.LineBasicMaterial({
                        color: new THREE.Color().setHSL(0.6, 1.0, 0.3 + (i / gridResolution) * 0.4),
                        transparent: true,
                        opacity: 0.8
                    });
                    
                    const fieldLine = new THREE.Line(lineGeometry, lineMaterial);
                    fieldGroup.add(fieldLine);
                }
            }
        }
        
        // Add central neutron star
        const nsGeometry = new THREE.SphereGeometry(6, 32, 32);
        const nsMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x6699ff,
            emissive: 0x112244
        });
        const nsCore = new THREE.Mesh(nsGeometry, nsMaterial);
        fieldGroup.add(nsCore);
        
        // Add coordinate axes
        const axesHelper = new THREE.AxesHelper(40);
        fieldGroup.add(axesHelper);
        
        this.scenes.magnetic.add(fieldGroup);
    }

    createSurfaceMap() {
        console.log('Creating surface temperature map...');
        
        // Create detailed 2D projection of neutron star surface
        const mapGeometry = new THREE.PlaneGeometry(80, 40, 128, 64);
        const positions = mapGeometry.attributes.position.array;
        const colors = new Float32Array(positions.length);
        
        // Generate temperature map based on magnetic field geometry
        const ns = this.physics.neutronStar;
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i];
            const y = positions[i + 1];
            
            // Convert to spherical coordinates (longitude, latitude)
            const longitude = (x / 80) * 2 * Math.PI;
            const latitude = (y / 40) * Math.PI;
            
            // Calculate magnetic field strength at this position
            const magneticColatitude = Math.acos(
                Math.cos(latitude) * Math.cos(ns.magneticTilt * Math.PI / 180) + 
                Math.sin(latitude) * Math.sin(ns.magneticTilt * Math.PI / 180) * Math.cos(longitude)
            );
            
            // Temperature based on magnetic field (hotspots at poles)
            const fieldStrength = Math.pow(Math.sin(magneticColatitude), 2);
            const temperature = 0.2 + fieldStrength * 0.8;
            
            // Add some noise for surface features
            const noise = (Math.sin(longitude * 8) + Math.sin(latitude * 6)) * 0.1;
            const finalTemp = Math.max(0, Math.min(1, temperature + noise));
            
            // Color mapping: blue (cold) to white (hot)
            colors[i] = 0.1 + finalTemp * 0.9;     // Red
            colors[i + 1] = 0.2 + finalTemp * 0.7; // Green  
            colors[i + 2] = 0.8 + finalTemp * 0.2; // Blue (neutron star base)
        }
        
        mapGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        
        const mapMaterial = new THREE.MeshBasicMaterial({
            vertexColors: true,
            side: THREE.DoubleSide
        });
        
        const surfaceMap = new THREE.Mesh(mapGeometry, mapMaterial);
        this.scenes.surface.add(surfaceMap);
        
        // Add coordinate grid and labels
        this.addSurfaceGrid();
        
        // Add temperature scale legend
        this.addTemperatureScale();
    }

    addSurfaceGrid() {
        const gridMaterial = new THREE.LineBasicMaterial({
            color: 0x666666,
            transparent: true,
            opacity: 0.6
        });
        
        // Longitude lines
        for (let lon = -150; lon <= 150; lon += 30) {
            const points = [];
            for (let lat = -90; lat <= 90; lat += 5) {
                const x = (lon / 180) * 40;
                const y = (lat / 90) * 20;
                points.push(new THREE.Vector3(x, y, 0.1));
            }
            
            const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
            const line = new THREE.Line(lineGeometry, gridMaterial);
            this.scenes.surface.add(line);
        }
        
        // Latitude lines  
        for (let lat = -60; lat <= 60; lat += 30) {
            const points = [];
            for (let lon = -180; lon <= 180; lon += 5) {
                const x = (lon / 180) * 40;
                const y = (lat / 90) * 20;
                points.push(new THREE.Vector3(x, y, 0.1));
            }
            
            const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
            const line = new THREE.Line(lineGeometry, gridMaterial);
            this.scenes.surface.add(line);
        }
    }

    addTemperatureScale() {
        // Create a temperature scale bar
        const scaleGeometry = new THREE.PlaneGeometry(8, 30, 1, 32);
        const scalePositions = scaleGeometry.attributes.position.array;
        const scaleColors = new Float32Array(scalePositions.length);
        
        for (let i = 0; i < scalePositions.length; i += 3) {
            const y = scalePositions[i + 1];
            const temp = (y + 15) / 30; // Normalize to 0-1
            
            scaleColors[i] = 0.1 + temp * 0.9;
            scaleColors[i + 1] = 0.2 + temp * 0.7;
            scaleColors[i + 2] = 0.8 + temp * 0.2;
        }
        
        scaleGeometry.setAttribute('color', new THREE.BufferAttribute(scaleColors, 3));
        
        const scaleMaterial = new THREE.MeshBasicMaterial({
            vertexColors: true,
            side: THREE.DoubleSide
        });
        
        const tempScale = new THREE.Mesh(scaleGeometry, scaleMaterial);
        tempScale.position.set(45, 0, 0.1);
        this.scenes.surface.add(tempScale);
    }

    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x112244, 0.4);
        this.scenes.main.add(ambientLight);
        
        // Neutron star surface emission
        const surfaceLight = new THREE.PointLight(0x6699ff, 3.0, 300);
        surfaceLight.position.set(0, 0, 0);
        surfaceLight.castShadow = true;
        surfaceLight.shadow.mapSize.width = 2048;
        surfaceLight.shadow.mapSize.height = 2048;
        this.scenes.main.add(surfaceLight);
        
        // Hotspot lights
        const hotspotLight1 = new THREE.SpotLight(0xffffff, 4.0, 200, Math.PI / 8, 0.3);
        hotspotLight1.position.set(0, 20, 0);
        hotspotLight1.castShadow = true;
        this.scenes.main.add(hotspotLight1);
        
        const hotspotLight2 = new THREE.SpotLight(0xffffff, 4.0, 200, Math.PI / 8, 0.3);
        hotspotLight2.position.set(0, -20, 0);
        hotspotLight2.castShadow = true;
        this.scenes.main.add(hotspotLight2);
        
        // Directional light for overall illumination
        const dirLight = new THREE.DirectionalLight(0x4488ff, 1.5);
        dirLight.position.set(100, 100, 50);
        dirLight.castShadow = true;
        dirLight.shadow.camera.left = -200;
        dirLight.shadow.camera.right = 200;
        dirLight.shadow.camera.top = 200;
        dirLight.shadow.camera.bottom = -200;
        this.scenes.main.add(dirLight);
    }

    setupMouseControls(container, camera) {
        let isMouseDown = false;
        let mouseX = 0;
        let mouseY = 0;
        let targetX = 0;
        let targetY = 0;

        container.addEventListener('mousedown', (event) => {
            isMouseDown = true;
            mouseX = (event.clientX / container.clientWidth) * 2 - 1;
            mouseY = -(event.clientY / container.clientHeight) * 2 + 1;
        });

        container.addEventListener('mousemove', (event) => {
            if (!isMouseDown) return;
            
            mouseX = (event.clientX / container.clientWidth) * 2 - 1;
            mouseY = -(event.clientY / container.clientHeight) * 2 + 1;
            
            targetX += (mouseX - targetX) * 0.05;
            targetY += (mouseY - targetY) * 0.05;
            
            const radius = 120;
            camera.position.x = Math.cos(targetX * Math.PI) * Math.cos(targetY * Math.PI / 2) * radius;
            camera.position.z = Math.sin(targetX * Math.PI) * Math.cos(targetY * Math.PI / 2) * radius;
            camera.position.y = Math.sin(targetY * Math.PI / 2) * radius;
            
            camera.lookAt(0, 0, 0);
        });

        container.addEventListener('mouseup', () => {
            isMouseDown = false;
        });

        container.addEventListener('wheel', (event) => {
            event.preventDefault();
            const scale = camera.position.length();
            const newScale = Math.max(30, Math.min(400, scale + event.deltaY * 0.02));
            camera.position.multiplyScalar(newScale / scale);
        });
    }

    initializeCharts() {
        console.log('Initializing charts...');
        
        setTimeout(() => {
            this.createPulsarChart();
            this.createSpectrumChart();
        }, 100);
    }

    createPulsarChart() {
        const canvas = document.querySelector('#pulsarChart canvas');
        if (!canvas) {
            console.log('Pulsar chart canvas not found');
            return;
        }

        const ctx = canvas.getContext('2d');
        const phases = [];
        const intensities = [];
        
        // Generate realistic pulsar profile with two peaks
        for (let phase = 0; phase <= 1; phase += 0.01) {
            phases.push(phase.toFixed(2));
            
            // Double-peaked profile typical of pulsars
            let intensity = 0.05; // baseline
            
            // First peak (main pulse)
            intensity += 0.9 * Math.exp(-Math.pow((phase - 0.25) * 12, 2));
            
            // Second peak (interpulse)
            intensity += 0.4 * Math.exp(-Math.pow((phase - 0.75) * 10, 2));
            
            // Bridge emission
            if (phase > 0.1 && phase < 0.9) {
                intensity += 0.1 * Math.exp(-Math.pow((phase - 0.5) * 4, 2));
            }
            
            // Add realistic noise
            intensity += (Math.random() - 0.5) * 0.08;
            intensity = Math.max(0, intensity);
            
            intensities.push(intensity);
        }

        this.charts.pulsar = new Chart(ctx, {
            type: 'line',
            data: {
                labels: phases,
                datasets: [{
                    label: 'Pulse Intensity',
                    data: intensities,
                    borderColor: '#00ffff',
                    backgroundColor: 'rgba(0, 255, 255, 0.1)',
                    fill: true,
                    tension: 0.1,
                    pointRadius: 0,
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: {
                    legend: {
                        labels: { color: '#ffffff', font: { size: 11 } }
                    },
                    title: {
                        display: true,
                        text: 'Pulsar Light Curve',
                        color: '#00ffff'
                    }
                },
                scales: {
                    x: { 
                        title: { display: true, text: 'Rotational Phase', color: '#ffffff' },
                        ticks: { color: '#888888', font: { size: 9 } },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y: { 
                        title: { display: true, text: 'Normalized Intensity', color: '#ffffff' },
                        ticks: { color: '#888888', font: { size: 9 } },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        min: 0,
                        max: 1.2
                    }
                }
            }
        });

        console.log('Pulsar chart created');
    }

    createSpectrumChart() {
        const canvas = document.querySelector('#spectrumChart canvas');
        if (!canvas) {
            console.log('Spectrum chart canvas not found');
            return;
        }

        const ctx = canvas.getContext('2d');
        const frequencies = [];
        const fluxes = [];
        
        // Generate neutron star spectrum (synchrotron + blackbody)
        for (let logFreq = 6; logFreq <= 12; logFreq += 0.3) {
            const freq = Math.pow(10, logFreq);
            frequencies.push((freq / 1e9).toFixed(1) + ' GHz');
            
            // Synchrotron power law + exponential cutoff
            let flux = Math.pow(freq / 1e8, -0.8) * Math.exp(-freq / 5e10);
            
            // Add thermal component
            flux += Math.exp(-freq / 1e11) * 0.3;
            
            // Scale by jet intensity
            flux *= this.physics.neutronStar.jetIntensity * 100;
            
            // Add realistic noise
            flux += flux * (Math.random() - 0.5) * 0.2;
            flux = Math.max(0.001, flux);
            
            fluxes.push(flux);
        }

        this.charts.spectrum = new Chart(ctx, {
            type: 'line',
            data: {
                labels: frequencies,
                datasets: [{
                    label: 'Spectral Flux',
                    data: fluxes,
                    borderColor: '#ff00ff',
                    backgroundColor: 'rgba(255, 0, 255, 0.1)',
                    fill: true,
                    tension: 0.3,
                    pointRadius: 1,
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#ffffff', font: { size: 10 } }
                    },
                    title: {
                        display: true,
                        text: 'Radio Spectrum',
                        color: '#ff00ff'
                    }
                },
                scales: {
                    x: { 
                        ticks: { color: '#888888', font: { size: 8 } },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y: { 
                        type: 'logarithmic',
                        title: { display: true, text: 'Flux (mJy)', color: '#ffffff' },
                        ticks: { color: '#888888', font: { size: 8 } },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                }
            }
        });

        console.log('Spectrum chart created');
    }

    initializeParameterSpace() {
        console.log('Initializing parameter space...');
        
        const container = document.getElementById('parameterSpace');
        if (!container || typeof d3 === 'undefined') {
            console.log('Parameter space container not found or D3 not loaded');
            return;
        }

        // Clear existing content
        container.innerHTML = '';

        // Create SVG for D3 parallel coordinates
        const margin = { top: 30, right: 30, bottom: 40, left: 30 };
        const width = container.clientWidth - margin.left - margin.right;
        const height = container.clientHeight - margin.top - margin.bottom;

        const svg = d3.select(container)
            .append('svg')
            .attr('width', width + margin.left + margin.right)
            .attr('height', height + margin.top + margin.bottom)
            .append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        // Parameter dimensions
        const dimensions = ['mass', 'radius', 'magneticField', 'rotationPeriod', 'surfaceTemp'];
        
        // Prepare data for visualization
        this.parameterData = Object.values(this.presets).map((preset, index) => ({
            ...preset,
            type: preset.name,
            index: index
        }));
        
        // Add current state
        this.parameterData.push({
            ...this.physics.neutronStar,
            type: 'Current',
            index: this.parameterData.length
        });

        // Create scales for each dimension
        const scales = {};
        dimensions.forEach(dim => {
            const values = this.parameterData.map(d => d[dim]);
            scales[dim] = d3.scaleLinear()
                .domain(d3.extent(values))
                .range([height, 0]);
        });

        // X scale for parallel coordinate positioning
        const x = d3.scalePoint()
            .domain(dimensions)
            .range([0, width]);

        // Color scale for different neutron star types
        const colorScale = d3.scaleOrdinal()
            .domain(['Standard Pulsar', 'Magnetar', 'Millisecond Pulsar', 'Accreting Pulsar', 'Current'])
            .range(['#00bfff', '#ff4444', '#44ff44', '#ffaa44', '#ff00ff']);

        // Draw background axes
        const axes = svg.selectAll('.axis')
            .data(dimensions)
            .enter().append('g')
            .attr('class', 'axis')
            .attr('transform', d => `translate(${x(d)},0)`);

        // Axis lines
        axes.append('line')
            .attr('y1', 0)
            .attr('y2', height)
            .style('stroke', '#00bfff')
            .style('stroke-width', 2)
            .style('opacity', 0.3);

        // Axis labels
        axes.append('text')
            .attr('text-anchor', 'middle')
            .attr('y', -15)
            .style('fill', '#00ffff')
            .style('font-size', '12px')
            .style('font-weight', 'bold')
            .text(d => {
                const labels = {
                    mass: 'Mass (M☉)',
                    radius: 'Radius (km)',
                    magneticField: 'B-field (G)',
                    rotationPeriod: 'Period (s)',
                    surfaceTemp: 'Temperature (K)'
                };
                return labels[d] || d;
            });

        // Add tick marks and values
        axes.each(function(dim) {
            const axis = d3.select(this);
            const scale = scales[dim];
            const ticks = scale.ticks(5);
            
            const tickGroups = axis.selectAll('.tick')
                .data(ticks)
                .enter().append('g')
                .attr('class', 'tick')
                .attr('transform', d => `translate(0,${scale(d)})`);
            
            tickGroups.append('line')
                .attr('x1', -5)
                .attr('x2', 5)
                .style('stroke', '#888888')
                .style('stroke-width', 1);
            
            tickGroups.append('text')
                .attr('x', 10)
                .attr('dy', '0.35em')
                .style('fill', '#888888')
                .style('font-size', '10px')
                .text(d => {
                    if (dim === 'magneticField') return d.toExponential(1);
                    if (dim === 'surfaceTemp') return (d / 1e6).toFixed(1) + 'M';
                    return d.toFixed(dim === 'rotationPeriod' ? 3 : 1);
                });
        });

        // Line generator
        const line = d3.line();
        
        // Draw data lines
        const dataLines = svg.selectAll('.data-line')
            .data(this.parameterData)
            .enter().append('path')
            .attr('class', 'data-line')
            .attr('d', d => {
                const coords = dimensions.map(dim => [x(dim), scales[dim](d[dim])]);
                return line(coords);
            })
            .style('fill', 'none')
            .style('stroke', d => colorScale(d.type))
            .style('stroke-width', d => d.type === 'Current' ? 4 : 2)
            .style('opacity', d => d.type === 'Current' ? 1 : 0.7)
            .style('stroke-dasharray', d => d.type === 'Current' ? '5,5' : 'none');

        // Add legend
        const legend = svg.append('g')
            .attr('class', 'legend')
            .attr('transform', `translate(${width - 150}, 20)`);

        const legendItems = legend.selectAll('.legend-item')
            .data(colorScale.domain())
            .enter().append('g')
            .attr('class', 'legend-item')
            .attr('transform', (d, i) => `translate(0, ${i * 20})`);

        legendItems.append('line')
            .attr('x1', 0)
            .attr('x2', 15)
            .style('stroke', d => colorScale(d))
            .style('stroke-width', 3)
            .style('stroke-dasharray', d => d === 'Current' ? '3,3' : 'none');

        legendItems.append('text')
            .attr('x', 20)
            .attr('dy', '0.35em')
            .style('fill', '#ffffff')
            .style('font-size', '11px')
            .text(d => d);

        console.log('Parameter space initialized');
    }

    setupControls() {
        console.log('Setting up controls...');
        
        // Preset selector
        const presetSelector = document.getElementById('presetSelector');
        if (presetSelector) {
            presetSelector.addEventListener('change', (e) => {
                this.loadPreset(e.target.value);
            });
        }

        // Parameter sliders with proper binding
        this.bindSlider('massSlider', (value) => {
            this.physics.neutronStar.mass = parseFloat(value);
            this.updateNeutronStar();
        });

        this.bindSlider('radiusSlider', (value) => {
            this.physics.neutronStar.radius = parseFloat(value);
            this.updateNeutronStar();
        });

        this.bindSlider('magneticFieldSlider', (value) => {
            this.physics.neutronStar.magneticField = parseFloat(value) * 1e12;
            this.updateMagneticField();
        });

        this.bindSlider('rotationSlider', (value) => {
            this.physics.neutronStar.rotationPeriod = parseFloat(value);
            this.updateRotation();
        });

        this.bindSlider('temperatureSlider', (value) => {
            this.physics.neutronStar.surfaceTemp = parseFloat(value) * 1e6;
            this.updateTemperature();
        });

        this.bindSlider('jetSlider', (value) => {
            this.physics.neutronStar.jetIntensity = parseFloat(value);
            this.updateJets();
        });

        this.bindSlider('timeScale', (value) => {
            this.timeScale = parseFloat(value);
            const valueSpan = document.querySelector('#timeScale + .slider-value');
            if (valueSpan) {
                valueSpan.textContent = parseFloat(value).toFixed(1) + 'x';
            }
        });

        // Physics toggles
        const toggles = {
            'magneticFieldToggle': 'magneticField',
            'jetsToggle': 'jets', 
            'accretionToggle': 'accretion',
            'pulsarBeamToggle': 'pulsarBeams',
            'lensingToggle': 'gravitationalLensing'
        };

        Object.entries(toggles).forEach(([toggleId, effect]) => {
            const toggle = document.getElementById(toggleId);
            if (toggle) {
                toggle.addEventListener('change', (e) => {
                    this.effects[effect] = e.target.checked;
                    this.updatePhysicsEffects();
                });
            }
        });

        // Camera presets
        document.getElementById('polarView')?.addEventListener('click', () => {
            this.setCameraView('polar');
        });

        document.getElementById('equatorialView')?.addEventListener('click', () => {
            this.setCameraView('equatorial');
        });

        document.getElementById('magneticView')?.addEventListener('click', () => {
            this.setCameraView('magnetic');
        });

        document.getElementById('jetView')?.addEventListener('click', () => {
            this.setCameraView('jet');
        });

        console.log('Controls setup complete');
    }

    bindSlider(sliderId, callback) {
        const slider = document.getElementById(sliderId);
        if (slider) {
            // Set initial value display
            const valueSpan = slider.nextElementSibling;
            if (valueSpan && valueSpan.classList.contains('slider-value')) {
                valueSpan.textContent = parseFloat(slider.value).toFixed(3);
            }
            
            slider.addEventListener('input', (e) => {
                const value = e.target.value;
                const valueSpan = e.target.nextElementSibling;
                if (valueSpan && valueSpan.classList.contains('slider-value')) {
                    valueSpan.textContent = parseFloat(value).toFixed(3);
                }
                callback(value);
            });
        } else {
            console.warn(`Slider ${sliderId} not found`);
        }
    }

    bindEvents() {
        console.log('Binding events...');
        
        // Mode switching
        document.getElementById('educationalMode')?.addEventListener('click', () => {
            this.setMode(true);
        });

        document.getElementById('cinematicMode')?.addEventListener('click', () => {
            this.setMode(false);
        });

        // Animation controls
        document.getElementById('playPause')?.addEventListener('click', () => {
            this.toggleAnimation();
        });

        document.getElementById('resetTime')?.addEventListener('click', () => {
            this.resetTime();
        });

        document.getElementById('singlePulse')?.addEventListener('click', () => {
            this.triggerSinglePulse();
        });

        document.getElementById('exportSnapshot')?.addEventListener('click', () => {
            this.exportSnapshot();
        });

        document.getElementById('exportCSV')?.addEventListener('click', () => {
            this.exportParameterCSV();
        });

        document.getElementById('resetCamera')?.addEventListener('click', () => {
            this.resetCamera();
        });

        // Resize handler
        window.addEventListener('resize', () => this.onWindowResize());

        console.log('Events bound');
    }

    loadPreset(presetName) {
        const preset = this.presets[presetName];
        if (!preset) return;

        console.log('Loading preset:', presetName);

        // Update physics parameters
        Object.assign(this.physics.neutronStar, preset);
        
        // Update UI sliders
        const sliders = {
            massSlider: preset.mass,
            radiusSlider: preset.radius,
            magneticFieldSlider: preset.magneticField / 1e12,
            rotationSlider: preset.rotationPeriod,
            temperatureSlider: preset.surfaceTemp / 1e6,
            jetSlider: preset.jetIntensity
        };
        
        Object.entries(sliders).forEach(([id, value]) => {
            const slider = document.getElementById(id);
            if (slider) {
                slider.value = value;
                const valueSpan = slider.nextElementSibling;
                if (valueSpan) {
                    valueSpan.textContent = value.toFixed(3);
                }
            }
        });

        this.calculateDerivedParameters();
        this.updateNeutronStar();
        this.updateReadouts();
        this.updateCharts();
        this.initializeParameterSpace(); // Refresh parameter space
    }

    setMode(educational) {
        this.educationalMode = educational;
        
        const educationalBtn = document.getElementById('educationalMode');
        const cinematicBtn = document.getElementById('cinematicMode');
        const overlay = document.getElementById('educationalOverlay');
        
        if (educational) {
            educationalBtn?.classList.add('active');
            cinematicBtn?.classList.remove('active');
            overlay?.classList.remove('hidden');
        } else {
            cinematicBtn?.classList.add('active');
            educationalBtn?.classList.remove('active');
            overlay?.classList.add('hidden');
        }
    }

    setCameraView(view) {
        const camera = this.cameras.main;
        if (!camera) return;

        const radius = 120;
        
        switch (view) {
            case 'polar':
                camera.position.set(0, radius, 0);
                break;
            case 'equatorial':
                camera.position.set(radius, 0, 0);
                break;
            case 'magnetic':
                const tilt = this.physics.neutronStar.magneticTilt * Math.PI / 180;
                camera.position.set(radius * Math.sin(tilt), radius * Math.cos(tilt), 0);
                break;
            case 'jet':
                camera.position.set(30, radius * 0.8, 30);
                break;
        }
        
        camera.lookAt(0, 0, 0);
    }

    startAnimation() {
        console.log('Starting animation...');
        
        const animate = () => {
            requestAnimationFrame(animate);
            
            const delta = this.clock.getDelta();
            
            if (this.isPlaying) {
                this.updateAnimation(delta);
            }
            
            this.updateStats();
            this.render();
        };
        
        animate();
    }

    updateAnimation(delta) {
        const ns = this.physics.neutronStar;
        const rotationRate = (2 * Math.PI) / ns.rotationPeriod;
        
        // Update rotation phase
        this.rotationPhase += delta * rotationRate * this.timeScale;
        if (this.rotationPhase >= 2 * Math.PI) {
            this.rotationPhase -= 2 * Math.PI;
            this.pulseNumber++;
        }
        
        // Rotate neutron star and associated components
        if (this.neutronStar) {
            this.neutronStar.rotation.y = this.rotationPhase;
        }
        
        if (this.magneticFieldLines) {
            this.magneticFieldLines.rotation.y = this.rotationPhase;
        }
        
        // Animate pulsar beams with lighthouse effect
        this.pulsarBeams.forEach((beam, index) => {
            const beamPhase = this.rotationPhase + index * Math.PI;
            beam.rotation.y = beamPhase;
            
            // Calculate beam visibility based on viewing angle
            const viewAngle = Math.abs(Math.sin(beamPhase));
            const intensity = Math.pow(viewAngle, 3) * 0.8 + 0.1;
            
            beam.children.forEach(child => {
                if (child.material) {
                    child.material.opacity = intensity * (child.type === 'Points' ? 0.9 : 0.3);
                }
            });
        });
        
        // Animate accretion disk
        if (this.accretionDisk) {
            this.accretionDisk.rotation.y += delta * 0.3 * this.timeScale;
            
            // Update disk particles with orbital motion
            const diskParticles = this.accretionDisk.children.find(child => child.type === 'Points');
            if (diskParticles) {
                const positions = diskParticles.geometry.attributes.position.array;
                const velocities = diskParticles.userData.velocities;
                
                for (let i = 0; i < positions.length; i += 3) {
                    positions[i] += velocities[i] * delta * this.timeScale * 10;
                    positions[i + 2] += velocities[i + 2] * delta * this.timeScale * 10;
                    
                    // Maintain circular orbits
                    const radius = Math.sqrt(positions[i] * positions[i] + positions[i + 2] * positions[i + 2]);
                    if (radius > ns.radius * 10) {
                        const scale = (ns.radius * 2.5) / radius;
                        positions[i] *= scale;
                        positions[i + 2] *= scale;
                    }
                }
                
                diskParticles.geometry.attributes.position.needsUpdate = true;
            }
        }
        
        // Animate jets with particle flow
        this.jets.forEach(jet => {
            const jetParticles = jet.children[1];
            if (jetParticles && jetParticles.userData.velocities) {
                const positions = jetParticles.geometry.attributes.position.array;
                const velocities = jetParticles.userData.velocities;
                const pole = jetParticles.userData.pole;
                
                for (let i = 0; i < positions.length; i += 3) {
                    positions[i + 1] += velocities[i + 1] * delta * this.timeScale * 50;
                    
                    // Reset particles that have moved too far
                    if (Math.abs(positions[i + 1]) > 130) {
                        positions[i + 1] = pole * 20 + (Math.random() - 0.5) * 10;
                    }
                }
                
                jetParticles.geometry.attributes.position.needsUpdate = true;
            }
        });
        
        // Update time displays
        const phaseDisplay = document.getElementById('rotationPhase');
        const periodDisplay = document.getElementById('pulsarPeriod');
        const pulseDisplay = document.getElementById('pulseNumber');
        
        if (phaseDisplay) phaseDisplay.textContent = `Phase: ${(this.rotationPhase / (2 * Math.PI)).toFixed(2)}`;
        if (periodDisplay) periodDisplay.textContent = `Period: ${ns.rotationPeriod.toFixed(3)}s`;
        if (pulseDisplay) pulseDisplay.textContent = `Pulse #${this.pulseNumber}`;
        
        // Update pulsar chart with phase indicator if needed
        if (this.charts.pulsar && this.charts.pulsar.data) {
            // Could add a vertical line to show current phase
        }
    }

    updateNeutronStar() {
        this.calculateDerivedParameters();
        this.updateReadouts();
        
        // Update neutron star visual scale
        if (this.neutronStar) {
            const scaleFactor = this.physics.neutronStar.radius / 11; // Normalize to 11km
            this.neutronStar.scale.set(scaleFactor, scaleFactor, scaleFactor);
        }
        
        // Update parameter space visualization
        this.initializeParameterSpace();
    }

    updateMagneticField() {
        // Update field line visibility and intensity
        if (this.magneticFieldLines) {
            const fieldStrength = Math.log10(this.physics.neutronStar.magneticField / 1e12);
            const intensity = Math.min(1, Math.max(0.2, (fieldStrength + 2) / 4));
            
            this.magneticFieldLines.children.forEach(line => {
                if (line.material) {
                    line.material.opacity = intensity * 0.7;
                }
            });
        }
        
        this.updateReadouts();
    }

    updateRotation() {
        this.updateReadouts();
    }

    updateJets() {
        const intensity = this.physics.neutronStar.jetIntensity;
        
        this.jets.forEach(jet => {
            jet.children.forEach(child => {
                if (child.material) {
                    child.material.opacity = intensity * (child.type === 'Points' ? 0.8 : 0.4);
                }
            });
        });
        
        this.updateCharts();
    }

    updateTemperature() {
        // Update surface hotspot colors and intensity
        if (this.surfaceHotspots) {
            const temp = this.physics.neutronStar.surfaceTemp;
            const color = this.temperatureToColor(temp);
            const intensity = Math.min(1, temp / 2e6);
            
            this.surfaceHotspots.children.forEach(hotspot => {
                if (hotspot.material) {
                    hotspot.material.color.setHex(color);
                    hotspot.material.opacity = 0.7 + intensity * 0.3;
                }
            });
        }
        
        this.updateReadouts();
    }

    temperatureToColor(temperature) {
        // Convert temperature to realistic blackbody color
        const t = temperature / 1e6; // Normalize to millions of K
        
        if (t < 0.3) return 0xff2222; // Red
        if (t < 0.8) return 0xff6644; // Orange
        if (t < 1.5) return 0xffaa44; // Yellow
        if (t < 3.0) return 0xffff88; // Light yellow
        if (t < 8.0) return 0xffffff; // White
        return 0xccddff; // Blue-white
    }

    updatePhysicsEffects() {
        if (this.magneticFieldLines) {
            this.magneticFieldLines.visible = this.effects.magneticField;
        }
        
        this.jets.forEach(jet => {
            jet.visible = this.effects.jets;
        });
        
        if (this.accretionDisk) {
            this.accretionDisk.visible = this.effects.accretion;
        }
        
        this.pulsarBeams.forEach(beam => {
            beam.visible = this.effects.pulsarBeams;
        });
    }

    updateReadouts() {
        const derived = this.physics.derived;
        
        document.getElementById('schwarzschildRadius').textContent = `${derived.schwarzschildRadius.toFixed(1)} km`;
        document.getElementById('surfaceGravity').textContent = `${(derived.surfaceGravity / 1e11).toFixed(1)}×10¹¹ m/s²`;
        document.getElementById('magneticDipole').textContent = `${(derived.magneticDipole / 1e25).toFixed(1)}×10²⁵ G·cm³`;
        document.getElementById('spindownLuminosity').textContent = `${(derived.spindownLuminosity / 1e28).toFixed(1)}×10²⁸ erg/s`;
        document.getElementById('lightCylinder').textContent = `${Math.floor(derived.lightCylinder / 1000)},${Math.floor(derived.lightCylinder % 1000).toString().padStart(3, '0')} km`;
        document.getElementById('corotationRadius').textContent = `${Math.floor(derived.corotationRadius / 1000)},${Math.floor(derived.corotationRadius % 1000).toString().padStart(3, '0')} km`;
    }

    updateCharts() {
        // Update spectrum based on current parameters
        if (this.charts.spectrum) {
            const data = this.charts.spectrum.data.datasets[0].data;
            const jetIntensity = this.physics.neutronStar.jetIntensity;
            
            data.forEach((value, index) => {
                const freq = Math.pow(10, 6 + index * 0.3);
                let flux = Math.pow(freq / 1e8, -0.8) * Math.exp(-freq / 5e10);
                flux += Math.exp(-freq / 1e11) * 0.3;
                flux *= jetIntensity * 100;
                flux += flux * (Math.random() - 0.5) * 0.1; // Small noise variation
                data[index] = Math.max(0.001, flux);
            });
            
            this.charts.spectrum.update('none');
        }
    }

    updateStats() {
        this.stats.frameCount++;
        const now = performance.now();
        
        if (now - this.stats.lastTime >= 1000) {
            this.stats.fps = this.stats.frameCount;
            this.stats.frameCount = 0;
            this.stats.lastTime = now;
            
            // Update performance display
            const fpsElement = document.getElementById('fpsCounter');
            const particleElement = document.getElementById('particleCount');
            const fieldLineElement = document.getElementById('fieldLineCount');
            
            if (fpsElement) fpsElement.textContent = this.stats.fps;
            if (particleElement) particleElement.textContent = this.stats.particleCount.toLocaleString();
            if (fieldLineElement) fieldLineElement.textContent = this.stats.fieldLineCount;
        }
    }

    render() {
        // Render all viewports
        if (this.renderers.main && this.scenes.main && this.cameras.main) {
            this.renderers.main.render(this.scenes.main, this.cameras.main);
        }
        
        if (this.renderers.magnetic && this.scenes.magnetic && this.cameras.magnetic) {
            // Slowly rotate magnetic field view for better visualization
            this.cameras.magnetic.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.003);
            this.cameras.magnetic.lookAt(0, 0, 0);
            this.renderers.magnetic.render(this.scenes.magnetic, this.cameras.magnetic);
        }
        
        if (this.renderers.surface && this.scenes.surface && this.cameras.surface) {
            this.renderers.surface.render(this.scenes.surface, this.cameras.surface);
        }
    }

    toggleAnimation() {
        this.isPlaying = !this.isPlaying;
        const btn = document.getElementById('playPause');
        if (btn) {
            btn.textContent = this.isPlaying ? '⏸️ Pause' : '▶️ Play';
        }
    }

    resetTime() {
        this.rotationPhase = 0;
        this.pulseNumber = 0;
        this.clock = new THREE.Clock();
    }

    triggerSinglePulse() {
        // Advance by exactly one rotation period
        if (!this.isPlaying) {
            const rotationRate = (2 * Math.PI) / this.physics.neutronStar.rotationPeriod;
            this.rotationPhase += rotationRate * 0.1; // Small step
            if (this.rotationPhase >= 2 * Math.PI) {
                this.rotationPhase = 0;
                this.pulseNumber++;
            }
        }
    }

    resetCamera() {
        if (this.cameras.main) {
            this.cameras.main.position.set(80, 30, 80);
            this.cameras.main.lookAt(0, 0, 0);
        }
    }

    exportSnapshot() {
        if (this.renderers.main) {
            const canvas = this.renderers.main.domElement;
            const link = document.createElement('a');
            link.download = `neutron-star-${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        }
    }

    exportParameterCSV() {
        const data = [
            ['Parameter', 'Value', 'Unit', 'Description'],
            ['Mass', this.physics.neutronStar.mass, 'Solar masses', 'Neutron star mass'],
            ['Radius', this.physics.neutronStar.radius, 'km', 'Neutron star radius'],
            ['Magnetic Field', this.physics.neutronStar.magneticField, 'Gauss', 'Surface magnetic field strength'],
            ['Rotation Period', this.physics.neutronStar.rotationPeriod, 'seconds', 'Rotation period'],
            ['Surface Temperature', this.physics.neutronStar.surfaceTemp, 'Kelvin', 'Surface temperature'],
            ['Jet Intensity', this.physics.neutronStar.jetIntensity, 'normalized', 'Relativistic jet intensity'],
            ['Schwarzschild Radius', this.physics.derived.schwarzschildRadius, 'km', 'Gravitational radius'],
            ['Surface Gravity', this.physics.derived.surfaceGravity, 'm/s²', 'Surface gravitational acceleration'],
            ['Magnetic Dipole', this.physics.derived.magneticDipole, 'G·cm³', 'Magnetic dipole moment'],
            ['Light Cylinder', this.physics.derived.lightCylinder, 'km', 'Light cylinder radius'],
            ['Corotation Radius', this.physics.derived.corotationRadius, 'km', 'Magnetospheric corotation radius'],
            ['Spindown Luminosity', this.physics.derived.spindownLuminosity, 'erg/s', 'Rotational energy loss rate']
        ];
        
        const csvContent = data.map(row => row.join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `neutron-star-parameters-${Date.now()}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }

    onWindowResize() {
        // Update all renderers and cameras
        Object.keys(this.renderers).forEach(key => {
            const renderer = this.renderers[key];
            const camera = this.cameras[key];
            const container = renderer.domElement.parentElement;
            
            if (container && camera) {
                const width = container.clientWidth;
                const height = container.clientHeight;
                
                if (width > 0 && height > 0) {
                    renderer.setSize(width, height);
                    
                    if (camera.isPerspectiveCamera) {
                        camera.aspect = width / height;
                        camera.updateProjectionMatrix();
                    } else if (camera.isOrthographicCamera) {
                        camera.left = -width / 20;
                        camera.right = width / 20;
                        camera.top = height / 20;
                        camera.bottom = -height / 20;
                        camera.updateProjectionMatrix();
                    }
                }
            }
        });

        // Update charts
        Object.values(this.charts).forEach(chart => {
            if (chart && chart.resize) {
                setTimeout(() => chart.resize(), 100);
            }
        });

        // Update parameter space
        setTimeout(() => {
            if (document.getElementById('parameterSpace')) {
                this.initializeParameterSpace();
            }
        }, 200);
    }

    finishLoading() {
        console.log('Finishing loading...');
        
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
        
        // Complete final loading step
        const finalStep = document.getElementById('step5');
        if (finalStep) {
            finalStep.classList.remove('active');
            finalStep.classList.add('completed');
            finalStep.innerHTML = finalStep.innerHTML.replace('⟳', '✓');
        }

        // Initialize with default preset
        this.loadPreset('standard');
        
        console.log('Neutron Star Visualization initialized successfully');
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, checking dependencies...');
    
    if (typeof THREE === 'undefined') {
        console.error('Three.js not loaded');
        return;
    }
    
    if (typeof Chart === 'undefined') {
        console.error('Chart.js not loaded');
        return;
    }
    
    if (typeof d3 === 'undefined') {
        console.error('D3.js not loaded');
        return;
    }
    
    console.log('All dependencies loaded, initializing...');
    
    try {
        window.neutronStarViz = new NeutronStarVisualization();
    } catch (error) {
        console.error('Failed to initialize Neutron Star Visualization:', error);
    }
});