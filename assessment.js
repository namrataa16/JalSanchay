// =======================================
// JalSanchay RTRWH Assessment Engine
// =======================================

class RTRWHAssessment {
    constructor() {
        this.rainfallData = this.loadRainfallData();
        this.soilData = this.loadSoilData();
        this.costData = this.loadCostData();
        this.systemTypes = this.loadSystemTypes();
    }

    // Load Indian meteorological data (simplified)
    loadRainfallData() {
        return {
            'mumbai': { annual: 2400, monsoon: 2100, pattern: 'heavy-monsoon' },
            'delhi': { annual: 650, monsoon: 500, pattern: 'moderate-monsoon' },
            'bangalore': { annual: 950, monsoon: 600, pattern: 'dual-monsoon' },
            'chennai': { annual: 1200, monsoon: 800, pattern: 'northeast-monsoon' },
            'kolkata': { annual: 1600, monsoon: 1200, pattern: 'heavy-monsoon' },
            'hyderabad': { annual: 750, monsoon: 550, pattern: 'moderate-monsoon' },
            'pune': { annual: 700, monsoon: 550, pattern: 'moderate-monsoon' },
            'ahmedabad': { annual: 800, monsoon: 650, pattern: 'moderate-monsoon' },
            'jaipur': { annual: 550, monsoon: 450, pattern: 'light-monsoon' },
            'lucknow': { annual: 900, monsoon: 700, pattern: 'moderate-monsoon' },
            'default': { annual: 1000, monsoon: 750, pattern: 'moderate-monsoon' }
        };
    }

    // Load soil infiltration data
    loadSoilData() {
        return {
            'clay': { infiltration: 0.1, suitability: 0.3, rechargeFactor: 0.6 },
            'sandy': { infiltration: 0.8, suitability: 0.9, rechargeFactor: 0.95 },
            'loamy': { infiltration: 0.5, suitability: 0.8, rechargeFactor: 0.85 },
            'rocky': { infiltration: 0.05, suitability: 0.2, rechargeFactor: 0.3 },
            'unknown': { infiltration: 0.4, suitability: 0.6, rechargeFactor: 0.7 }
        };
    }

    // Load cost estimation data (in INR)
    loadCostData() {
        return {
            storage: {
                plastic: { costPerLiter: 15, maintenance: 0.02, lifespan: 10 },
                concrete: { costPerLiter: 25, maintenance: 0.01, lifespan: 20 },
                fiberglass: { costPerLiter: 35, maintenance: 0.015, lifespan: 15 }
            },
            filtration: {
                basic: { cost: 5000, maintenance: 500, efficiency: 0.85 },
                advanced: { cost: 15000, maintenance: 1000, efficiency: 0.95 },
                premium: { cost: 30000, maintenance: 1500, efficiency: 0.98 }
            },
            pipes: {
                pvc: { costPerMeter: 150, maintenance: 0.005, lifespan: 15 },
                hdpe: { costPerMeter: 200, maintenance: 0.003, lifespan: 20 }
            },
            installation: {
                basic: 15000,
                moderate: 25000,
                complex: 40000
            }
        };
    }

    // Load system type configurations
    loadSystemTypes() {
        return {
            'direct-use': {
                name: 'Direct Use System',
                description: 'Rainwater collected for immediate use',
                efficiency: 0.85,
                complexity: 'low',
                maintenance: 'low'
            },
            'storage': {
                name: 'Storage System',
                description: 'Rainwater stored for later use',
                efficiency: 0.80,
                complexity: 'medium',
                maintenance: 'medium'
            },
            'recharge': {
                name: 'Groundwater Recharge',
                description: 'Rainwater directed to recharge groundwater',
                efficiency: 0.75,
                complexity: 'medium',
                maintenance: 'low'
            },
            'hybrid': {
                name: 'Hybrid System',
                description: 'Combined storage and recharge system',
                efficiency: 0.82,
                complexity: 'high',
                maintenance: 'medium'
            }
        };
    }

    // Main assessment function
    async assessProperty(data) {
        try {
            // Validate input data
            this.validateAssessmentData(data);
            
            // Get location-specific data
            const locationData = this.getLocationData(data.location);
            const soilData = this.soilData[data.soilType] || this.soilData.unknown;
            
            // Calculate harvesting potential
            const harvestingPotential = this.calculateHarvestingPotential(data, locationData);
            
            // Determine optimal system type
            const optimalSystem = this.determineOptimalSystem(data, harvestingPotential, soilData);
            
            // Calculate storage requirements
            const storageRequirements = this.calculateStorageRequirements(data, harvestingPotential);
            
            // Calculate cost estimates
            const costEstimates = this.calculateCostEstimates(data, optimalSystem, storageRequirements);
            
            // Generate recommendations
            const recommendations = this.generateRecommendations(data, optimalSystem, harvestingPotential);
            
            // Calculate environmental impact
            const environmentalImpact = this.calculateEnvironmentalImpact(harvestingPotential);
            
            // Generate implementation timeline
            const implementation = this.generateImplementationPlan(data, optimalSystem);
            
            const assessment = {
                id: this.generateAssessmentId(),
                timestamp: new Date().toISOString(),
                propertyData: data,
                locationData,
                harvestingPotential,
                optimalSystem,
                storageRequirements,
                costEstimates,
                recommendations,
                environmentalImpact,
                implementation,
                feasibility: this.calculateFeasibilityScore(harvestingPotential, costEstimates, data)
            };
            
            // Save assessment
            this.saveAssessment(assessment);
            
            return assessment;
            
        } catch (error) {
            throw new Error(`Assessment failed: ${error.message}`);
        }
    }

    // Validate assessment data
    validateAssessmentData(data) {
        const required = ['roofArea', 'occupants', 'propertyType', 'roofType', 'soilType'];
        
        for (const field of required) {
            if (!data[field]) {
                throw new Error(`${field} is required for assessment`);
            }
        }
        
        if (data.roofArea < 10 || data.roofArea > 10000) {
            throw new Error('Roof area must be between 10 and 10,000 square meters');
        }
        
        if (data.occupants < 1 || data.occupants > 100) {
            throw new Error('Number of occupants must be between 1 and 100');
        }
    }

    // Get location-specific data
    getLocationData(location) {
        const cityName = location.toLowerCase().split(',')[0].trim();
        
        // Try to match with known cities
        for (const city in this.rainfallData) {
            if (cityName.includes(city) || city.includes(cityName)) {
                return {
                    city: city,
                    rainfall: this.rainfallData[city],
                    zone: this.getClimateZone(city)
                };
            }
        }
        
        // Use default data if city not found
        return {
            city: 'default',
            rainfall: this.rainfallData.default,
            zone: 'temperate'
        };
    }

    // Calculate rainwater harvesting potential
    calculateHarvestingPotential(data, locationData) {
        // Runoff coefficient based on roof type
        const runoffCoefficients = {
            'concrete': 0.85,
            'tiles': 0.75,
            'metal': 0.95,
            'asbestos': 0.80,
            'other': 0.75
        };
        
        const runoffCoefficient = runoffCoefficients[data.roofType] || 0.75;
        
        // Calculate annual harvestable water (in liters)
        const annualRainfall = locationData.rainfall.annual; // mm
        const roofArea = parseFloat(data.roofArea); // sq.m
        
        const annualPotential = roofArea * annualRainfall * runoffCoefficient;
        const monsoonPotential = roofArea * locationData.rainfall.monsoon * runoffCoefficient;
        const monthlyAverage = annualPotential / 12;
        
        // Calculate seasonal distribution
        const seasonalDistribution = this.calculateSeasonalDistribution(locationData.rainfall.pattern);
        
        return {
            annual: Math.round(annualPotential),
            monsoon: Math.round(monsoonPotential),
            monthly: Math.round(monthlyAverage),
            daily: Math.round(annualPotential / 365),
            peakDaily: Math.round(monsoonPotential / 120), // Assuming 120 monsoon days
            seasonal: seasonalDistribution,
            runoffCoefficient,
            efficiency: this.calculateCollectionEfficiency(data)
        };
    }

    // Calculate seasonal distribution
    calculateSeasonalDistribution(pattern) {
        switch (pattern) {
            case 'heavy-monsoon':
                return {
                    monsoon: 0.85,
                    postMonsoon: 0.10,
                    winter: 0.02,
                    summer: 0.03
                };
            case 'moderate-monsoon':
                return {
                    monsoon: 0.70,
                    postMonsoon: 0.15,
                    winter: 0.08,
                    summer: 0.07
                };
            case 'dual-monsoon':
                return {
                    monsoon: 0.60,
                    postMonsoon: 0.25,
                    winter: 0.10,
                    summer: 0.05
                };
            default:
                return {
                    monsoon: 0.70,
                    postMonsoon: 0.15,
                    winter: 0.08,
                    summer: 0.07
                };
        }
    }

    // Calculate collection efficiency
    calculateCollectionEfficiency(data) {
        let efficiency = 0.90; // Base efficiency
        
        // Adjust based on roof slope
        if (data.roofSlope === 'flat') efficiency -= 0.05;
        if (data.roofSlope === 'steep') efficiency += 0.02;
        
        // Adjust based on building height (more floors = better collection)
        const floors = parseInt(data.buildingHeight) || 1;
        if (floors > 2) efficiency += 0.02;
        
        return Math.min(efficiency, 0.95);
    }

    // Determine optimal system type
    determineOptimalSystem(data, potential, soilData) {
        const waterConsumption = parseInt(data.waterConsumption) || (data.occupants * 200);
        const dailyNeed = waterConsumption;
        const openSpace = parseFloat(data.openSpace) || 0;
        const purposes = data.waterPurpose || ['domestic'];
        
        let systemType = 'storage';
        let reasoning = [];
        
        // Check if groundwater recharge is suitable
        if (soilData.suitability > 0.7 && openSpace > 20) {
            if (purposes.includes('recharge')) {
                systemType = 'recharge';
                reasoning.push('Good soil conditions and space for recharge');
            } else {
                systemType = 'hybrid';
                reasoning.push('Suitable for combined storage and recharge');
            }
        }
        
        // Check if storage is sufficient
        if (potential.daily < dailyNeed * 0.5) {
            if (systemType !== 'recharge') {
                systemType = 'storage';
                reasoning.push('Limited rainfall requires storage optimization');
            }
        }
        
        // For commercial/industrial, prefer hybrid systems
        if (data.propertyType === 'commercial' || data.propertyType === 'industrial') {
            systemType = 'hybrid';
            reasoning.push('Commercial properties benefit from hybrid systems');
        }
        
        const system = this.systemTypes[systemType];
        
        return {
            type: systemType,
            name: system.name,
            description: system.description,
            efficiency: system.efficiency,
            complexity: system.complexity,
            maintenance: system.maintenance,
            reasoning: reasoning,
            components: this.getSystemComponents(systemType, data, potential)
        };
    }

    // Get system components
    getSystemComponents(systemType, data, potential) {
        const components = {
            collection: {
                gutters: { required: true, description: 'Roof gutters for water collection' },
                downpipes: { required: true, description: 'Downpipes to channel water' },
                firstFlush: { required: true, description: 'First flush diverter' }
            }
        };
        
        switch (systemType) {
            case 'storage':
            case 'hybrid':
                components.storage = {
                    tank: { required: true, description: 'Water storage tank' },
                    pump: { required: true, description: 'Water pump system' },
                    distribution: { required: true, description: 'Distribution network' }
                };
                break;
        }
        
        switch (systemType) {
            case 'recharge':
            case 'hybrid':
                components.recharge = {
                    rechargeWell: { required: true, description: 'Recharge well or pit' },
                    filtration: { required: true, description: 'Pre-filtration system' },
                    overflow: { required: true, description: 'Overflow management' }
                };
                break;
        }
        
        // Add filtration based on intended use
        const purposes = data.waterPurpose || ['domestic'];
        if (purposes.includes('drinking')) {
            components.treatment = {
                filtration: { required: true, description: 'Multi-stage water treatment' },
                disinfection: { required: true, description: 'UV or chemical disinfection' },
                testing: { required: true, description: 'Regular water quality testing' }
            };
        }
        
        return components;
    }

    // Calculate storage requirements
    calculateStorageRequirements(data, potential) {
        const occupants = parseInt(data.occupants);
        const waterConsumption = parseInt(data.waterConsumption) || (occupants * 200);
        
        // Calculate storage based on consumption and dry period
        const dailyConsumption = waterConsumption;
        const dryPeriodDays = 30; // Assume 30 days dry period
        
        // Minimum storage for dry period
        const minimumStorage = dailyConsumption * dryPeriodDays;
        
        // Optimal storage (considering monsoon peaks)
        const optimalStorage = Math.min(
            potential.peakDaily * 3, // Store 3 days of peak collection
            dailyConsumption * 45 // Or 45 days consumption
        );
        
        // Maximum practical storage
        const maxStorage = potential.monthly * 2;
        
        return {
            minimum: Math.round(minimumStorage),
            optimal: Math.round(optimalStorage),
            maximum: Math.round(maxStorage),
            recommended: Math.round(optimalStorage),
            dimensions: this.calculateTankDimensions(optimalStorage),
            efficiency: Math.min((potential.daily / dailyConsumption), 1.0)
        };
    }

    // Calculate tank dimensions
    calculateTankDimensions(volume) {
        // Assuming cylindrical tank
        const heightOptions = [2, 2.5, 3]; // Common heights in meters
        
        return heightOptions.map(height => {
            const baseArea = volume / (height * 1000); // Convert liters to cubic meters
            const radius = Math.sqrt(baseArea / Math.PI);
            const diameter = radius * 2;
            
            return {
                volume: volume,
                height: height,
                diameter: Math.round(diameter * 100) / 100,
                area: Math.round(baseArea * 100) / 100
            };
        });
    }

    // Calculate cost estimates
    calculateCostEstimates(data, system, storage) {
        const costs = {
            storage: 0,
            filtration: 0,
            pipes: 0,
            installation: 0,
            maintenance: 0,
            total: 0
        };
        
        // Storage costs
        if (system.components.storage) {
            const storageType = this.getOptimalStorageType(data, storage);
            costs.storage = storage.recommended * storageType.costPerLiter;
        }
        
        // Filtration costs
        if (system.components.treatment) {
            costs.filtration = this.costData.filtration.advanced.cost;
        } else if (system.components.recharge) {
            costs.filtration = this.costData.filtration.basic.cost;
        }
        
        // Piping costs (estimate based on roof area)
        const roofArea = parseFloat(data.roofArea);
        const pipeLength = Math.sqrt(roofArea) * 4; // Rough estimate
        costs.pipes = pipeLength * this.costData.pipes.pvc.costPerMeter;
        
        // Installation costs
        costs.installation = this.costData.installation[system.complexity] || this.costData.installation.moderate;
        
        // Annual maintenance costs
        costs.maintenance = costs.storage * 0.02 + costs.filtration * 0.1 + costs.pipes * 0.005;
        
        // Total costs
        costs.total = costs.storage + costs.filtration + costs.pipes + costs.installation;
        
        // Calculate ROI and payback period
        const waterSavings = this.calculateWaterSavings(data, storage);
        
        return {
            breakdown: costs,
            savings: waterSavings,
            roi: this.calculateROI(costs.total, waterSavings.annual),
            payback: Math.round(costs.total / waterSavings.annual * 10) / 10,
            financing: this.getFinancingOptions(costs.total)
        };
    }

    // Calculate water savings
    calculateWaterSavings(data, storage) {
        const currentWaterCost = 25; // INR per 1000 liters (average)
        const occupants = parseInt(data.occupants);
        const currentConsumption = parseInt(data.waterConsumption) || (occupants * 200);
        
        // Calculate annual savings based on harvesting potential vs consumption
        const waterSaved = Math.min(storage.recommended * 365 / 1000, currentConsumption * 365 / 1000);
        const annualSavings = waterSaved * currentWaterCost;
        
        return {
            annual: Math.round(annualSavings),
            monthly: Math.round(annualSavings / 12),
            litersPerYear: Math.round(waterSaved),
            percentageSavings: Math.round((waterSaved / (currentConsumption * 365 / 1000)) * 100)
        };
    }

    // Calculate ROI
    calculateROI(investment, annualSavings) {
        const roi = (annualSavings / investment) * 100;
        return Math.round(roi * 10) / 10;
    }

    // Get optimal storage type
    getOptimalStorageType(data, storage) {
        const budget = data.budget;
        const volume = storage.recommended;
        
        if (budget === 'low' || volume < 5000) {
            return this.costData.storage.plastic;
        } else if (budget === 'high' || volume > 20000) {
            return this.costData.storage.concrete;
        } else {
            return this.costData.storage.fiberglass;
        }
    }

    // Generate recommendations
    generateRecommendations(data, system, potential) {
        const recommendations = {
            immediate: [],
            shortTerm: [],
            longTerm: [],
            maintenance: [],
            optimization: []
        };
        
        // Immediate actions
        recommendations.immediate.push({
            action: 'Conduct site survey',
            description: 'Detailed survey of roof condition and drainage',
            priority: 'high',
            cost: 2000
        });
        
        recommendations.immediate.push({
            action: 'Install first flush diverter',
            description: 'Divert initial dirty water away from storage',
            priority: 'high',
            cost: 3000
        });
        
        // Short-term (3-6 months)
        recommendations.shortTerm.push({
            action: 'Install primary system components',
            description: `Set up ${system.name.toLowerCase()} infrastructure`,
            priority: 'high',
            cost: 25000
        });
        
        // Long-term (6+ months)
        recommendations.longTerm.push({
            action: 'Monitor and optimize',
            description: 'Track system performance and make adjustments',
            priority: 'medium',
            cost: 5000
        });
        
        // Maintenance recommendations
        recommendations.maintenance.push({
            action: 'Monthly inspection',
            description: 'Check gutters, pipes, and storage for blockages',
            frequency: 'monthly',
            cost: 500
        });
        
        recommendations.maintenance.push({
            action: 'Annual cleaning',
            description: 'Deep clean storage tanks and filtration systems',
            frequency: 'annually',
            cost: 3000
        });
        
        // Optimization suggestions
        if (potential.daily < data.occupants * 150) {
            recommendations.optimization.push({
                action: 'Increase collection area',
                description: 'Consider collecting from adjacent surfaces',
                impact: 'high'
            });
        }
        
        if (data.roofType === 'asbestos') {
            recommendations.optimization.push({
                action: 'Upgrade roof material',
                description: 'Consider metal roofing for better collection efficiency',
                impact: 'medium'
            });
        }
        
        return recommendations;
    }

    // Calculate environmental impact
    calculateEnvironmentalImpact(potential) {
        const annualHarvest = potential.annual / 1000; // Convert to cubic meters
        
        return {
            waterConserved: Math.round(annualHarvest),
            co2Saved: Math.round(annualHarvest * 0.15), // Rough estimate: 0.15 kg CO2 per cubic meter
            energySaved: Math.round(annualHarvest * 0.25), // kWh saved from reduced pumping
            groundwaterRecharged: Math.round(annualHarvest * 0.8), // Assuming 80% recharge efficiency
            impactRating: this.getEnvironmentalRating(annualHarvest)
        };
    }

    // Get environmental rating
    getEnvironmentalRating(annualHarvest) {
        if (annualHarvest > 100) return 'Excellent';
        if (annualHarvest > 50) return 'Good';
        if (annualHarvest > 20) return 'Fair';
        return 'Limited';
    }

    // Generate implementation plan
    generateImplementationPlan(data, system) {
        const timeline = data.timeline || 'medium';
        const complexity = system.complexity;
        
        let phases = [];
        
        // Phase 1: Planning and Preparation
        phases.push({
            phase: 1,
            name: 'Planning & Preparation',
            duration: '2-3 weeks',
            tasks: [
                'Site survey and assessment',
                'Obtain necessary permits',
                'Finalize system design',
                'Procure materials'
            ],
            cost: 15000
        });
        
        // Phase 2: Installation
        phases.push({
            phase: 2,
            name: 'System Installation',
            duration: complexity === 'high' ? '4-6 weeks' : '2-4 weeks',
            tasks: [
                'Install collection system (gutters, pipes)',
                'Set up storage/recharge infrastructure',
                'Install filtration systems',
                'Connect distribution network'
            ],
            cost: 35000
        });
        
        // Phase 3: Testing and Commissioning
        phases.push({
            phase: 3,
            name: 'Testing & Commissioning',
            duration: '1-2 weeks',
            tasks: [
                'System testing and calibration',
                'Water quality testing',
                'User training',
                'Documentation handover'
            ],
            cost: 8000
        });
        
        // Adjust timeline based on user preference
        if (timeline === 'immediate') {
            phases.forEach(phase => {
                phase.duration = phase.duration.replace(/(\d+)-(\d+)/, (match, p1, p2) => {
                    return p1; // Use shorter duration
                });
            });
        } else if (timeline === 'long') {
            phases.forEach(phase => {
                phase.duration = phase.duration.replace(/(\d+)-(\d+)/, (match, p1, p2) => {
                    return p2; // Use longer duration
                });
            });
        }
        
        return {
            totalDuration: this.calculateTotalDuration(phases),
            phases: phases,
            criticalPath: this.identifyCriticalPath(phases),
            permits: this.getRequiredPermits(data),
            contractors: this.getRecommendedContractors(data.location)
        };
    }

    // Calculate feasibility score
    calculateFeasibilityScore(potential, costs, data) {
        let score = 0;
        let factors = [];
        
        // Technical feasibility (40%)
        const technicalScore = this.calculateTechnicalFeasibility(potential, data);
        score += technicalScore * 0.4;
        factors.push({ factor: 'Technical', score: technicalScore, weight: 0.4 });
        
        // Economic feasibility (35%)
        const economicScore = this.calculateEconomicFeasibility(costs, data);
        score += economicScore * 0.35;
        factors.push({ factor: 'Economic', score: economicScore, weight: 0.35 });
        
        // Environmental feasibility (15%)
        const environmentalScore = this.calculateEnvironmentalFeasibility(potential);
        score += environmentalScore * 0.15;
        factors.push({ factor: 'Environmental', score: environmentalScore, weight: 0.15 });
        
        // Social feasibility (10%)
        const socialScore = this.calculateSocialFeasibility(data);
        score += socialScore * 0.1;
        factors.push({ factor: 'Social', score: socialScore, weight: 0.1 });
        
        return {
            overall: Math.round(score),
            factors: factors,
            rating: this.getFeasibilityRating(score),
            recommendations: this.getFeasibilityRecommendations(score, factors)
        };
    }

    // Calculate technical feasibility
    calculateTechnicalFeasibility(potential, data) {
        let score = 0;
        
        // Roof area adequacy
        if (data.roofArea > 100) score += 25;
        else if (data.roofArea > 50) score += 20;
        else score += 10;
        
        // Rainfall adequacy
        if (potential.annual > 50000) score += 25;
        else if (potential.annual > 25000) score += 20;
        else if (potential.annual > 10000) score += 15;
        else score += 5;
        
        // Roof type suitability
        const roofScores = { 'metal': 25, 'concrete': 20, 'tiles': 18, 'asbestos': 15, 'other': 10 };
        score += roofScores[data.roofType] || 10;
        
        // Space availability
        const openSpace = parseFloat(data.openSpace) || 0;
        if (openSpace > 50) score += 25;
        else if (openSpace > 20) score += 20;
        else if (openSpace > 10) score += 15;
        else score += 5;
        
        return Math.min(score, 100);
    }

    // Calculate economic feasibility
    calculateEconomicFeasibility(costs, data) {
        let score = 0;
        
        // Payback period
        if (costs.payback < 3) score += 30;
        else if (costs.payback < 5) score += 25;
        else if (costs.payback < 8) score += 15;
        else if (costs.payback < 12) score += 10;
        else score += 5;
        
        // ROI
        if (costs.roi > 20) score += 25;
        else if (costs.roi > 15) score += 20;
        else if (costs.roi > 10) score += 15;
        else if (costs.roi > 5) score += 10;
        else score += 5;
        
        // Budget alignment
        const budget = data.budget;
        const totalCost = costs.breakdown.total;
        
        if (budget === 'premium' || totalCost < 100000) score += 25;
        else if (budget === 'high' || totalCost < 200000) score += 20;
        else if (budget === 'medium' || totalCost < 300000) score += 15;
        else score += 5;
        
        // Water savings percentage
        if (costs.savings.percentageSavings > 50) score += 20;
        else if (costs.savings.percentageSavings > 30) score += 15;
        else if (costs.savings.percentageSavings > 15) score += 10;
        else score += 5;
        
        return Math.min(score, 100);
    }

    // Calculate environmental feasibility
    calculateEnvironmentalFeasibility(potential) {
        const annualHarvest = potential.annual / 1000;
        
        if (annualHarvest > 100) return 100;
        if (annualHarvest > 50) return 80;
        if (annualHarvest > 25) return 60;
        if (annualHarvest > 10) return 40;
        return 20;
    }

    // Calculate social feasibility
    calculateSocialFeasibility(data) {
        let score = 50; // Base score
        
        // Property type bonus
        if (data.propertyType === 'institutional') score += 20;
        else if (data.propertyType === 'commercial') score += 15;
        else if (data.propertyType === 'residential') score += 10;
        
        // Occupancy bonus
        const occupants = parseInt(data.occupants);
        if (occupants > 10) score += 15;
        else if (occupants > 5) score += 10;
        else score += 5;
        
        // Account type bonus (indicates engagement level)
        if (data.accountType === 'government') score += 15;
        else if (data.accountType === 'organization') score += 10;
        else score += 5;
        
        return Math.min(score, 100);
    }

    // Get feasibility rating
    getFeasibilityRating(score) {
        if (score >= 80) return 'Highly Feasible';
        if (score >= 65) return 'Feasible';
        if (score >= 50) return 'Moderately Feasible';
        if (score >= 35) return 'Challenging';
        return 'Not Recommended';
    }

    // Utility functions
    generateAssessmentId() {
        return 'RTRWH_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    saveAssessment(assessment) {
        // Save to localStorage for demo
        const assessments = JSON.parse(localStorage.getItem('jalSanchayAssessments') || '[]');
        assessments.unshift(assessment);
        
        // Keep only last 10 assessments
        if (assessments.length > 10) {
            assessments.splice(10);
        }
        
        localStorage.setItem('jalSanchayAssessments', JSON.stringify(assessments));
    }

    getClimateZone(city) {
        const zones = {
            'mumbai': 'tropical',
            'delhi': 'subtropical',
            'bangalore': 'temperate',
            'chennai': 'tropical',
            'kolkata': 'subtropical',
            'hyderabad': 'tropical',
            'pune': 'tropical',
            'ahmedabad': 'arid',
            'jaipur': 'arid',
            'lucknow': 'subtropical'
        };
        return zones[city] || 'temperate';
    }

    getFinancingOptions(totalCost) {
        return [
            {
                type: 'Government Subsidy',
                amount: Math.min(totalCost * 0.3, 50000),
                description: 'Up to 30% subsidy under rainwater harvesting schemes'
            },
            {
                type: 'Bank Loan',
                amount: totalCost * 0.8,
                interest: '8.5%',
                description: 'Home improvement loan for water conservation'
            },
            {
                type: 'EMI Option',
                monthly: Math.round(totalCost / 24),
                tenure: '24 months',
                description: 'Easy monthly installments'
            }
        ];
    }

    calculateTotalDuration(phases) {
        return phases.reduce((total, phase) => {
            const weeks = phase.duration.match(/(\d+)/)[1];
            return total + parseInt(weeks);
        }, 0) + ' weeks';
    }

    identifyCriticalPath(phases) {
        return phases.map(phase => phase.name);
    }

    getRequiredPermits(data) {
        const permits = ['Building Permission'];
        
        if (data.propertyType === 'commercial') {
            permits.push('Commercial Water Permit');
        }
        
        if (data.groundwaterDepth && parseFloat(data.groundwaterDepth) < 10) {
            permits.push('Groundwater Recharge Permit');
        }
        
        return permits;
    }

    getRecommendedContractors(location) {
        return [
            {
                name: 'Certified RTRWH Contractors',
                contact: 'Available through local municipal corporation',
                rating: 4.5,
                specialization: 'Residential systems'
            },
            {
                name: 'Water Conservation Specialists',
                contact: 'Contact through state water board',
                rating: 4.3,
                specialization: 'Commercial systems'
            }
        ];
    }

    getFeasibilityRecommendations(score, factors) {
        const recommendations = [];
        
        factors.forEach(factor => {
            if (factor.score < 50) {
                recommendations.push(`Improve ${factor.factor.toLowerCase()} feasibility through targeted interventions`);
            }
        });
        
        if (score < 50) {
            recommendations.push('Consider phased implementation to improve feasibility');
            recommendations.push('Explore government incentives and subsidies');
        }
        
        return recommendations;
    }
}

// Export for use in dashboard
window.RTRWHAssessment = RTRWHAssessment;