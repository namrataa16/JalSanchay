// =======================================
// JalSanchay Dashboard System
// =======================================

document.addEventListener('DOMContentLoaded', function() {
    // Wait a bit for auth.js to initialize
    setTimeout(initDashboard, 100);
});

// Global variables
let currentAssessment = null;
let assessmentEngine = null;
let visualization3D = null;

function initDashboard() {
    // Check if user is logged in
    let isLoggedIn = false;
    
    if (window.JalSanchayAuth && window.JalSanchayAuth.isUserLoggedIn) {
        isLoggedIn = window.JalSanchayAuth.isUserLoggedIn();
    } else {
        // Fallback: check localStorage/sessionStorage directly
        const userData = localStorage.getItem('jalSanchayUser') || sessionStorage.getItem('jalSanchayUser');
        isLoggedIn = userData !== null;
    }
    
    if (!isLoggedIn) {
        // Show login required message instead of redirect
        showLoginRequiredMessage();
        return;
    }
    
    // Initialize components
    initUserInterface();
    initAssessmentEngine();
    initNavigation();
    initAssessmentForm();
    init3DVisualization();
    loadAssessmentHistory();
    
    // Show welcome message
    showWelcomeMessage();
    
    // Add sample data for testing
    addSampleDataIfEmpty();
}

function initUserInterface() {
    let user = null;
    
    if (window.JalSanchayAuth && window.JalSanchayAuth.getCurrentUser) {
        user = window.JalSanchayAuth.getCurrentUser();
    } else {
        // Fallback: get user data directly from storage
        const userData = localStorage.getItem('jalSanchayUser') || sessionStorage.getItem('jalSanchayUser');
        if (userData) {
            try {
                user = JSON.parse(userData);
            } catch (e) {
                console.error('Failed to parse user data:', e);
            }
        }
    }
    
    if (user) {
        document.getElementById('userName').textContent = user.name || 'User';
        document.getElementById('userType').textContent = user.type || 'Individual';
    }
    
    // Initialize dropdown menu
    const userMenu = document.getElementById('userMenu');
    const dropdownMenu = document.getElementById('dropdownMenu');
    
    if (userMenu && dropdownMenu) {
        userMenu.addEventListener('click', () => {
            dropdownMenu.classList.toggle('show');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!userMenu.contains(e.target)) {
                dropdownMenu.classList.remove('show');
            }
        });
    }
    
    // Logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('Are you sure you want to logout?')) {
                if (window.JalSanchayAuth && window.JalSanchayAuth.logout) {
                    window.JalSanchayAuth.logout();
                } else {
                    // Fallback logout
                    localStorage.removeItem('jalSanchayUser');
                    sessionStorage.removeItem('jalSanchayUser');
                    window.location.href = 'index.html';
                }
            }
        });
    }
}

function initAssessmentEngine() {
    if (window.RTRWHAssessment) {
        assessmentEngine = new window.RTRWHAssessment();
    } else {
        console.error('RTRWH Assessment engine not loaded');
    }
}

function initNavigation() {
    const menuItems = document.querySelectorAll('.menu-item');
    const contentSections = document.querySelectorAll('.content-section');
    
    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            const sectionName = item.getAttribute('data-section');
            
            // Update active menu item
            menuItems.forEach(mi => mi.classList.remove('active'));
            item.classList.add('active');
            
            // Show corresponding content section
            contentSections.forEach(section => {
                section.classList.remove('active');
            });
            
            const targetSection = document.getElementById(`${sectionName}-section`);
            if (targetSection) {
                targetSection.classList.add('active');
                
                // Special handling for visualization section
                if (sectionName === 'visualization') {
                    setTimeout(() => {
                        if (visualization3D) {
                            if (currentAssessment) {
                                visualization3D.visualizeSystem(currentAssessment);
                            } else {
                                // Load first sample assessment for visualization
                                const assessments = JSON.parse(localStorage.getItem('jalSanchayAssessments') || '[]');
                                if (assessments.length > 0) {
                                    currentAssessment = assessments[0];
                                    visualization3D.visualizeSystem(currentAssessment);
                                    showNotification('Showing sample assessment in 3D view', 'info');
                                } else {
                                    // Show basic system if no assessments available
                                    visualization3D.createBasicSystem();
                                }
                            }
                        }
                    }, 100);
                }
            }
        });
    });
}

function initAssessmentForm() {
    const assessmentForm = document.getElementById('assessmentForm');
    if (!assessmentForm) return;
    
    assessmentForm.addEventListener('submit', handleAssessmentSubmission);
    
    // Auto-save draft functionality
    const inputs = assessmentForm.querySelectorAll('input, select');
    inputs.forEach(input => {
        input.addEventListener('change', saveDraft);
    });
    
    // Load draft if exists
    loadDraft();
    
    // Form validation
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
    });
}

async function handleAssessmentSubmission(e) {
    e.preventDefault();
    
    if (!assessmentEngine) {
        showNotification('Assessment engine not available', 'error');
        return;
    }
    
    // Show loading state
    showAssessmentLoading(true);
    
    try {
        // Collect form data
        const formData = collectFormData();
        
        // Validate form data
        if (!validateFormData(formData)) {
            showAssessmentLoading(false);
            return;
        }
        
        // Perform assessment
        const assessment = await assessmentEngine.assessProperty(formData);
        
        // Store current assessment
        currentAssessment = assessment;
        
        // Display results
        displayAssessmentResults(assessment);
        
        // Switch to results view
        switchToSection('results');
        
        // Clear draft
        clearDraft();
        
        // Show success notification
        showNotification('Assessment completed successfully!', 'success');
        
    } catch (error) {
        console.error('Assessment failed:', error);
        showNotification(error.message || 'Assessment failed. Please try again.', 'error');
    } finally {
        showAssessmentLoading(false);
    }
}

function collectFormData() {
    const form = document.getElementById('assessmentForm');
    const formData = new FormData(form);
    const data = {};
    
    for (const [key, value] of formData.entries()) {
        if (key === 'waterPurpose') {
            // Handle multiple select
            if (!data[key]) data[key] = [];
            data[key].push(value);
        } else {
            data[key] = value;
        }
    }
    
    return data;
}

function validateFormData(data) {
    const requiredFields = [
        'propertyName', 'location', 'occupants', 'propertyType',
        'roofArea', 'roofType', 'roofSlope', 'buildingHeight', 'soilType'
    ];
    
    const errors = [];
    
    requiredFields.forEach(field => {
        if (!data[field] || data[field].trim() === '') {
            errors.push(`${getFieldLabel(field)} is required`);
        }
    });
    
    // Validate numeric fields
    if (data.roofArea && (parseFloat(data.roofArea) < 10 || parseFloat(data.roofArea) > 10000)) {
        errors.push('Roof area must be between 10 and 10,000 square meters');
    }
    
    if (data.occupants && (parseInt(data.occupants) < 1 || parseInt(data.occupants) > 100)) {
        errors.push('Number of occupants must be between 1 and 100');
    }
    
    if (errors.length > 0) {
        showNotification(errors.join('. '), 'error');
        return false;
    }
    
    return true;
}

function validateField(e) {
    const field = e.target;
    const value = field.value.trim();
    const name = field.name;
    
    // Clear previous errors
    clearFieldError(field);
    
    // Validate based on field type
    switch (name) {
        case 'roofArea':
            if (value && (parseFloat(value) < 10 || parseFloat(value) > 10000)) {
                showFieldError(field, 'Must be between 10 and 10,000 sq.m');
            }
            break;
        case 'occupants':
            if (value && (parseInt(value) < 1 || parseInt(value) > 100)) {
                showFieldError(field, 'Must be between 1 and 100');
            }
            break;
        case 'openSpace':
            if (value && parseFloat(value) < 0) {
                showFieldError(field, 'Cannot be negative');
            }
            break;
        case 'waterConsumption':
            if (value && parseFloat(value) < 50) {
                showFieldError(field, 'Minimum 50 liters per day');
            }
            break;
    }
}

function displayAssessmentResults(assessment) {
    const resultsContainer = document.getElementById('resultsContainer');
    if (!resultsContainer) return;
    
    resultsContainer.innerHTML = '';
    
    // Overview Card
    const overviewCard = createOverviewCard(assessment);
    resultsContainer.appendChild(overviewCard);
    
    // Potential Card
    const potentialCard = createPotentialCard(assessment.harvestingPotential);
    resultsContainer.appendChild(potentialCard);
    
    // System Recommendation Card
    const systemCard = createSystemCard(assessment.optimalSystem);
    resultsContainer.appendChild(systemCard);
    
    // Cost Analysis Card
    const costCard = createCostCard(assessment.costEstimates);
    resultsContainer.appendChild(costCard);
    
    // Environmental Impact Card
    const environmentCard = createEnvironmentCard(assessment.environmentalImpact);
    resultsContainer.appendChild(environmentCard);
    
    // Recommendations Card
    const recommendationsCard = createRecommendationsCard(assessment.recommendations);
    resultsContainer.appendChild(recommendationsCard);
    
    // Implementation Plan Card
    const implementationCard = createImplementationCard(assessment.implementation);
    resultsContainer.appendChild(implementationCard);
}

function createOverviewCard(assessment) {
    const card = document.createElement('div');
    card.className = 'result-card fade-in';
    
    const feasibility = assessment.feasibility;
    const statusColor = feasibility.overall >= 70 ? '#22c55e' : feasibility.overall >= 50 ? '#f59e0b' : '#ef4444';
    
    card.innerHTML = `
        <div class="result-header">
            <div class="result-icon" style="background: linear-gradient(135deg, ${statusColor}, ${statusColor}88)">
                <i class="fas fa-chart-pie"></i>
            </div>
            <div>
                <h3 class="result-title">Assessment Overview</h3>
                <p style="color: ${statusColor}; font-weight: 600;">${feasibility.rating}</p>
            </div>
        </div>
        
        <div class="result-stats">
            <div class="stat-item">
                <span class="stat-value">${feasibility.overall}%</span>
                <span class="stat-label">Feasibility Score</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${Math.round(assessment.harvestingPotential.annual/1000)}K</span>
                <span class="stat-label">Annual Potential (L)</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">₹${assessment.costEstimates.breakdown.total.toLocaleString()}</span>
                <span class="stat-label">Total Cost</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${assessment.costEstimates.payback}</span>
                <span class="stat-label">Payback (Years)</span>
            </div>
        </div>
        
        <div style="margin-top: 1rem;">
            <h4 style="margin-bottom: 0.5rem;">System Recommendation</h4>
            <p style="color: var(--gray-600);">${assessment.optimalSystem.name}: ${assessment.optimalSystem.description}</p>
        </div>
    `;
    
    return card;
}

function createPotentialCard(potential) {
    const card = document.createElement('div');
    card.className = 'result-card slide-in-left';
    
    card.innerHTML = `
        <div class="result-header">
            <div class="result-icon">
                <i class="fas fa-tint"></i>
            </div>
            <div>
                <h3 class="result-title">Rainwater Harvesting Potential</h3>
            </div>
        </div>
        
        <div class="result-stats">
            <div class="stat-item">
                <span class="stat-value">${Math.round(potential.annual/1000)}K</span>
                <span class="stat-label">Annual (Liters)</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${Math.round(potential.monthly/1000)}K</span>
                <span class="stat-label">Monthly Avg (Liters)</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${potential.daily}</span>
                <span class="stat-label">Daily Avg (Liters)</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${Math.round(potential.efficiency * 100)}%</span>
                <span class="stat-label">Collection Efficiency</span>
            </div>
        </div>
        
        <div style="margin-top: 1rem;">
            <canvas id="potentialChart" width="400" height="200"></canvas>
        </div>
    `;
    
    // Draw seasonal chart
    setTimeout(() => drawSeasonalChart(potential), 100);
    
    return card;
}

function createSystemCard(system) {
    const card = document.createElement('div');
    card.className = 'result-card slide-in-right';
    
    const componentsHtml = Object.keys(system.components).map(category => {
        const categoryComponents = system.components[category];
        const componentList = Object.keys(categoryComponents)
            .filter(comp => categoryComponents[comp].required)
            .map(comp => `<li>${comp.charAt(0).toUpperCase() + comp.slice(1)}</li>`)
            .join('');
        
        return `
            <div>
                <h5 style="color: var(--primary-600); margin-bottom: 0.5rem;">
                    ${category.charAt(0).toUpperCase() + category.slice(1)}
                </h5>
                <ul style="margin: 0; padding-left: 1rem;">${componentList}</ul>
            </div>
        `;
    }).join('');
    
    card.innerHTML = `
        <div class="result-header">
            <div class="result-icon">
                <i class="fas fa-cogs"></i>
            </div>
            <div>
                <h3 class="result-title">${system.name}</h3>
                <p style="color: var(--gray-600);">${system.description}</p>
            </div>
        </div>
        
        <div class="result-stats">
            <div class="stat-item">
                <span class="stat-value">${Math.round(system.efficiency * 100)}%</span>
                <span class="stat-label">System Efficiency</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${system.complexity}</span>
                <span class="stat-label">Complexity</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${system.maintenance}</span>
                <span class="stat-label">Maintenance</span>
            </div>
        </div>
        
        <div style="margin-top: 1rem;">
            <h4 style="margin-bottom: 1rem;">System Components</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                ${componentsHtml}
            </div>
        </div>
        
        ${system.reasoning.length > 0 ? `
            <div style="margin-top: 1rem; padding: 1rem; background: var(--primary-50); border-radius: 0.5rem;">
                <h5 style="color: var(--primary-700); margin-bottom: 0.5rem;">Why this system?</h5>
                <ul style="margin: 0; color: var(--primary-600);">
                    ${system.reasoning.map(reason => `<li>${reason}</li>`).join('')}
                </ul>
            </div>
        ` : ''}
    `;
    
    return card;
}

function createCostCard(costs) {
    const card = document.createElement('div');
    card.className = 'result-card bounce-in';
    
    const roiColor = costs.roi > 15 ? '#22c55e' : costs.roi > 10 ? '#f59e0b' : '#ef4444';
    
    card.innerHTML = `
        <div class="result-header">
            <div class="result-icon">
                <i class="fas fa-rupee-sign"></i>
            </div>
            <div>
                <h3 class="result-title">Cost Analysis</h3>
            </div>
        </div>
        
        <div class="result-stats">
            <div class="stat-item">
                <span class="stat-value">₹${costs.breakdown.total.toLocaleString()}</span>
                <span class="stat-label">Total Investment</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">₹${costs.savings.annual.toLocaleString()}</span>
                <span class="stat-label">Annual Savings</span>
            </div>
            <div class="stat-item">
                <span class="stat-value" style="color: ${roiColor}">${costs.roi}%</span>
                <span class="stat-label">ROI</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${costs.payback} years</span>
                <span class="stat-label">Payback Period</span>
            </div>
        </div>
        
        <div style="margin-top: 1rem;">
            <h4 style="margin-bottom: 1rem;">Cost Breakdown</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.5rem;">
                <div style="display: flex; justify-content: space-between; padding: 0.5rem; background: var(--gray-50); border-radius: 0.5rem;">
                    <span>Storage:</span>
                    <span>₹${costs.breakdown.storage.toLocaleString()}</span>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 0.5rem; background: var(--gray-50); border-radius: 0.5rem;">
                    <span>Filtration:</span>
                    <span>₹${costs.breakdown.filtration.toLocaleString()}</span>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 0.5rem; background: var(--gray-50); border-radius: 0.5rem;">
                    <span>Piping:</span>
                    <span>₹${costs.breakdown.pipes.toLocaleString()}</span>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 0.5rem; background: var(--gray-50); border-radius: 0.5rem;">
                    <span>Installation:</span>
                    <span>₹${costs.breakdown.installation.toLocaleString()}</span>
                </div>
            </div>
        </div>
        
        ${costs.financing && costs.financing.length > 0 ? `
            <div style="margin-top: 1rem;">
                <h4 style="margin-bottom: 1rem;">Financing Options</h4>
                <div style="display: grid; gap: 0.5rem;">
                    ${costs.financing.map(option => `
                        <div style="padding: 0.75rem; border: 1px solid var(--gray-200); border-radius: 0.5rem;">
                            <div style="font-weight: 600; color: var(--primary-600);">${option.type}</div>
                            <div style="font-size: 0.875rem; color: var(--gray-600);">${option.description}</div>
                            ${option.amount ? `<div style="font-weight: 500;">Amount: ₹${Math.round(option.amount).toLocaleString()}</div>` : ''}
                            ${option.monthly ? `<div style="font-weight: 500;">Monthly: ₹${option.monthly.toLocaleString()}</div>` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}
    `;
    
    return card;
}

function createEnvironmentCard(impact) {
    const card = document.createElement('div');
    card.className = 'result-card fade-in';
    
    card.innerHTML = `
        <div class="result-header">
            <div class="result-icon" style="background: linear-gradient(135deg, var(--secondary-500), var(--secondary-300));">
                <i class="fas fa-leaf"></i>
            </div>
            <div>
                <h3 class="result-title">Environmental Impact</h3>
                <p style="color: var(--secondary-600); font-weight: 600;">${impact.impactRating} Impact</p>
            </div>
        </div>
        
        <div class="result-stats">
            <div class="stat-item">
                <span class="stat-value">${impact.waterConserved}</span>
                <span class="stat-label">Water Saved (m³/year)</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${impact.co2Saved}</span>
                <span class="stat-label">CO₂ Reduced (kg/year)</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${impact.energySaved}</span>
                <span class="stat-label">Energy Saved (kWh/year)</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${impact.groundwaterRecharged}</span>
                <span class="stat-label">Groundwater Recharged (m³)</span>
            </div>
        </div>
        
        <div style="margin-top: 1rem; padding: 1rem; background: var(--secondary-50); border-radius: 0.5rem;">
            <div style="display: flex; align-items: center; gap: 0.5rem; color: var(--secondary-700);">
                <i class="fas fa-info-circle"></i>
                <span style="font-weight: 600;">Environmental Benefits</span>
            </div>
            <p style="margin: 0.5rem 0 0 0; color: var(--secondary-600); font-size: 0.875rem;">
                Your rainwater harvesting system will contribute to water conservation, reduce carbon footprint, 
                and support groundwater recharge in your area.
            </p>
        </div>
    `;
    
    return card;
}

function createRecommendationsCard(recommendations) {
    const card = document.createElement('div');
    card.className = 'result-card slide-in-left';
    
    const createRecommendationSection = (title, items, icon) => {
        if (!items || items.length === 0) return '';
        
        return `
            <div style="margin-bottom: 1rem;">
                <h5 style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; color: var(--primary-600);">
                    <i class="fas fa-${icon}"></i>
                    ${title}
                </h5>
                <div style="display: grid; gap: 0.5rem;">
                    ${items.map(item => `
                        <div style="padding: 0.75rem; border-left: 3px solid var(--primary-300); background: var(--primary-50); border-radius: 0 0.5rem 0.5rem 0;">
                            <div style="font-weight: 600; color: var(--gray-800);">${item.action}</div>
                            <div style="font-size: 0.875rem; color: var(--gray-600); margin: 0.25rem 0;">${item.description}</div>
                            ${item.cost ? `<div style="font-size: 0.875rem; color: var(--primary-600); font-weight: 500;">Cost: ₹${item.cost.toLocaleString()}</div>` : ''}
                            ${item.priority ? `<span style="background: var(--accent-${item.priority === 'high' ? 'red' : 'yellow'}); color: white; padding: 0.125rem 0.5rem; border-radius: 1rem; font-size: 0.75rem;">${item.priority}</span>` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    };
    
    card.innerHTML = `
        <div class="result-header">
            <div class="result-icon">
                <i class="fas fa-lightbulb"></i>
            </div>
            <div>
                <h3 class="result-title">Recommendations</h3>
            </div>
        </div>
        
        ${createRecommendationSection('Immediate Actions', recommendations.immediate, 'bolt')}
        ${createRecommendationSection('Short-term (3-6 months)', recommendations.shortTerm, 'clock')}
        ${createRecommendationSection('Long-term (6+ months)', recommendations.longTerm, 'calendar')}
        ${createRecommendationSection('Maintenance', recommendations.maintenance, 'tools')}
        ${createRecommendationSection('Optimization', recommendations.optimization, 'chart-line')}
    `;
    
    return card;
}

function createImplementationCard(implementation) {
    const card = document.createElement('div');
    card.className = 'result-card slide-in-right';
    
    card.innerHTML = `
        <div class="result-header">
            <div class="result-icon">
                <i class="fas fa-tasks"></i>
            </div>
            <div>
                <h3 class="result-title">Implementation Plan</h3>
                <p style="color: var(--gray-600);">Total Duration: ${implementation.totalDuration}</p>
            </div>
        </div>
        
        <div style="margin: 1rem 0;">
            <h4 style="margin-bottom: 1rem;">Implementation Phases</h4>
            <div style="display: grid; gap: 1rem;">
                ${implementation.phases.map((phase, index) => `
                    <div style="border: 1px solid var(--gray-200); border-radius: 0.5rem; overflow: hidden;">
                        <div style="background: var(--primary-50); padding: 1rem; border-bottom: 1px solid var(--gray-200);">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <h5 style="color: var(--primary-700); margin: 0;">Phase ${phase.phase}: ${phase.name}</h5>
                                <span style="background: var(--primary-500); color: white; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.875rem;">
                                    ${phase.duration}
                                </span>
                            </div>
                        </div>
                        <div style="padding: 1rem;">
                            <div style="margin-bottom: 0.5rem;">
                                <strong>Tasks:</strong>
                            </div>
                            <ul style="margin: 0; padding-left: 1rem; color: var(--gray-600);">
                                ${phase.tasks.map(task => `<li>${task}</li>`).join('')}
                            </ul>
                            <div style="margin-top: 0.5rem; color: var(--primary-600); font-weight: 500;">
                                Estimated Cost: ₹${phase.cost.toLocaleString()}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
        
        ${implementation.permits && implementation.permits.length > 0 ? `
            <div style="margin-top: 1rem;">
                <h4 style="margin-bottom: 0.5rem;">Required Permits</h4>
                <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                    ${implementation.permits.map(permit => `
                        <span style="background: var(--secondary-100); color: var(--secondary-700); padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.875rem;">
                            ${permit}
                        </span>
                    `).join('')}
                </div>
            </div>
        ` : ''}
    `;
    
    return card;
}

function drawSeasonalChart(potential) {
    const canvas = document.getElementById('potentialChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const seasonal = potential.seasonal;
    
    // Simple bar chart
    const seasons = ['Monsoon', 'Post-Monsoon', 'Winter', 'Summer'];
    const values = [seasonal.monsoon, seasonal.postMonsoon, seasonal.winter, seasonal.summer];
    const colors = ['#3b82f6', '#10b981', '#6b7280', '#f59e0b'];
    
    const chartWidth = canvas.width - 80;
    const chartHeight = canvas.height - 60;
    const barWidth = chartWidth / seasons.length - 20;
    const maxValue = Math.max(...values);
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw bars
    seasons.forEach((season, index) => {
        const barHeight = (values[index] / maxValue) * chartHeight;
        const x = 40 + index * (barWidth + 20);
        const y = canvas.height - 40 - barHeight;
        
        // Draw bar
        ctx.fillStyle = colors[index];
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Draw label
        ctx.fillStyle = '#374151';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(season, x + barWidth/2, canvas.height - 10);
        
        // Draw value
        ctx.fillText(`${Math.round(values[index] * 100)}%`, x + barWidth/2, y - 5);
    });
    
    // Draw title
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Seasonal Water Distribution', 10, 20);
}

function init3DVisualization() {
    if (window.RTRWH3DVisualization) {
        try {
            visualization3D = new window.RTRWH3DVisualization('threejs-container');
            window.rtrwhVisualization = visualization3D; // Make globally available
            
            // Show a default system immediately
            setTimeout(() => {
                if (visualization3D) {
                    const assessments = JSON.parse(localStorage.getItem('jalSanchayAssessments') || '[]');
                    if (assessments.length > 0) {
                        // Show first sample assessment
                        visualization3D.visualizeSystem(assessments[0]);
                    } else {
                        // Show basic system
                        visualization3D.createBasicSystem();
                    }
                }
            }, 500);
        } catch (error) {
            console.error('Failed to initialize 3D visualization:', error);
            showVisualizationError();
        }
    } else {
        console.error('3D Visualization library not loaded');
        showVisualizationError();
    }
}

function showVisualizationError() {
    const container = document.getElementById('threejs-container');
    if (container) {
        container.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--gray-600);">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 1rem; color: var(--accent-yellow);"></i>
                <h3>3D Visualization Unavailable</h3>
                <p>The 3D visualization feature requires WebGL support.</p>
                <p>Please use a modern browser or enable WebGL.</p>
            </div>
        `;
    }
}

function loadAssessmentHistory() {
    const assessments = JSON.parse(localStorage.getItem('jalSanchayAssessments') || '[]');
    const historyList = document.getElementById('historyList');
    
    if (!historyList) return;
    
    if (assessments.length === 0) {
        historyList.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--gray-500);">
                <i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                <h3>No assessments yet</h3>
                <p>Complete your first assessment to see results here.</p>
            </div>
        `;
        return;
    }
    
    historyList.innerHTML = assessments.map(assessment => `
        <div class="history-item" onclick="loadAssessment('${assessment.id}')">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                <h4 style="margin: 0; color: var(--primary-600);">${assessment.propertyData.propertyName || 'Unnamed Property'}</h4>
                <span style="font-size: 0.875rem; color: var(--gray-500);">
                    ${new Date(assessment.timestamp).toLocaleDateString()}
                </span>
            </div>
            <p style="margin: 0 0 0.5rem 0; color: var(--gray-600);">${assessment.propertyData.location}</p>
            <div style="display: flex; gap: 1rem; font-size: 0.875rem;">
                <span><strong>System:</strong> ${assessment.optimalSystem.name}</span>
                <span><strong>Potential:</strong> ${Math.round(assessment.harvestingPotential.annual/1000)}K L/year</span>
                <span><strong>Feasibility:</strong> ${assessment.feasibility.overall}%</span>
            </div>
        </div>
    `).join('');
}

function loadAssessment(assessmentId) {
    const assessments = JSON.parse(localStorage.getItem('jalSanchayAssessments') || '[]');
    const assessment = assessments.find(a => a.id === assessmentId);
    
    if (assessment) {
        currentAssessment = assessment;
        displayAssessmentResults(assessment);
        
        // Also update 3D visualization if available
        if (visualization3D) {
            try {
                visualization3D.visualizeSystem(assessment);
            } catch (error) {
                console.error('Failed to update 3D visualization:', error);
            }
        }
        
        switchToSection('results');
        showNotification('Assessment loaded successfully', 'success');
    }
}

function switchToSection(sectionName) {
    // Update active menu item
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-section') === sectionName) {
            item.classList.add('active');
        }
    });
    
    // Show section
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    const targetSection = document.getElementById(`${sectionName}-section`);
    if (targetSection) {
        targetSection.classList.add('active');
    }
}

// Form management functions
function saveDraft() {
    const formData = collectFormData();
    localStorage.setItem('jalSanchayDraft', JSON.stringify(formData));
}

function loadDraft() {
    const draft = localStorage.getItem('jalSanchayDraft');
    if (!draft) return;
    
    try {
        const data = JSON.parse(draft);
        const form = document.getElementById('assessmentForm');
        
        Object.keys(data).forEach(key => {
            const field = form.querySelector(`[name="${key}"]`);
            if (field) {
                if (field.type === 'checkbox') {
                    field.checked = data[key] === 'on';
                } else if (field.tagName === 'SELECT' && field.multiple) {
                    // Handle multiple select
                    Array.from(field.options).forEach(option => {
                        option.selected = data[key] && data[key].includes(option.value);
                    });
                } else {
                    field.value = data[key];
                }
            }
        });
        
        showNotification('Draft loaded', 'info');
    } catch (error) {
        console.error('Failed to load draft:', error);
    }
}

function clearDraft() {
    localStorage.removeItem('jalSanchayDraft');
}

// Form reset function
window.resetForm = function() {
    if (confirm('Are you sure you want to reset the form? All unsaved data will be lost.')) {
        document.getElementById('assessmentForm').reset();
        clearDraft();
        showNotification('Form reset successfully', 'info');
    }
};

// Utility functions
function showAssessmentLoading(show) {
    const btn = document.getElementById('assessmentBtn');
    const btnText = btn.querySelector('.btn-text');
    const btnLoader = btn.querySelector('.btn-loader');
    
    if (show) {
        btnText.style.display = 'none';
        btnLoader.style.display = 'block';
        btn.disabled = true;
    } else {
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        btn.disabled = false;
    }
}

function showFieldError(field, message) {
    // Remove existing error
    const existingError = field.parentNode.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
    
    // Add new error
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.style.cssText = 'color: var(--accent-red); font-size: 0.75rem; margin-top: 0.25rem;';
    errorDiv.textContent = message;
    
    field.parentNode.appendChild(errorDiv);
    field.style.borderColor = 'var(--accent-red)';
}

function clearFieldError(field) {
    const errorDiv = field.parentNode.querySelector('.field-error');
    if (errorDiv) {
        errorDiv.remove();
    }
    field.style.borderColor = '';
}

function getFieldLabel(fieldName) {
    const labels = {
        'propertyName': 'Property Name',
        'location': 'Location',
        'occupants': 'Number of Occupants',
        'propertyType': 'Property Type',
        'roofArea': 'Roof Area',
        'roofType': 'Roof Type',
        'roofSlope': 'Roof Slope',
        'buildingHeight': 'Building Height',
        'openSpace': 'Open Space',
        'soilType': 'Soil Type',
        'groundwaterDepth': 'Groundwater Depth',
        'waterSource': 'Water Source',
        'waterConsumption': 'Daily Water Consumption',
        'waterPurpose': 'Water Purpose',
        'budget': 'Budget Range',
        'timeline': 'Implementation Timeline'
    };
    return labels[fieldName] || fieldName;
}

function showNotification(message, type = 'info') {
    if (window.JalSanchayAuth && window.JalSanchayAuth.showNotification) {
        window.JalSanchayAuth.showNotification(message, type);
    } else {
        // Fallback notification system
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: white;
            border-radius: 8px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
            z-index: 10000;
            min-width: 300px;
            padding: 1rem;
            border-left: 4px solid ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6'};
        `;
        
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}" style="color: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6'};"></i>
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" style="margin-left: auto; background: none; border: none; cursor: pointer;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }
}

function showWelcomeMessage() {
    let user = null;
    
    if (window.JalSanchayAuth && window.JalSanchayAuth.getCurrentUser) {
        user = window.JalSanchayAuth.getCurrentUser();
    } else {
        // Fallback: get user data directly from storage
        const userData = localStorage.getItem('jalSanchayUser') || sessionStorage.getItem('jalSanchayUser');
        if (userData) {
            try {
                user = JSON.parse(userData);
            } catch (e) {
                console.error('Failed to parse user data:', e);
            }
        }
    }
    
    if (user && user.name) {
        setTimeout(() => {
            showNotification(`Welcome back, ${user.name}! Ready to assess your rainwater harvesting potential?`, 'success');
        }, 1000);
    }
}

function showLoginRequiredMessage() {
    const dashboardMain = document.querySelector('.dashboard-main');
    if (dashboardMain) {
        dashboardMain.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 60vh; text-align: center; padding: 2rem;">
                <div style="background: white; padding: 3rem; border-radius: 1rem; box-shadow: 0 10px 25px rgba(0,0,0,0.1); max-width: 500px;">
                    <i class="fas fa-lock" style="font-size: 4rem; color: var(--primary-500); margin-bottom: 1rem;"></i>
                    <h2 style="color: var(--gray-900); margin-bottom: 1rem;">Authentication Required</h2>
                    <p style="color: var(--gray-600); margin-bottom: 2rem; line-height: 1.6;">
                        Please login or create an account to access the JalSanchay dashboard and start your rainwater harvesting assessment.
                    </p>
                    <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                        <a href="login.html" style="background: linear-gradient(135deg, var(--primary-500), var(--secondary-500)); color: white; padding: 0.75rem 1.5rem; border-radius: 0.5rem; text-decoration: none; font-weight: 500;">
                            <i class="fas fa-sign-in-alt"></i> Login
                        </a>
                        <a href="signup.html" style="background: var(--gray-100); color: var(--gray-700); padding: 0.75rem 1.5rem; border-radius: 0.5rem; text-decoration: none; font-weight: 500; border: 1px solid var(--gray-300);">
                            <i class="fas fa-user-plus"></i> Sign Up
                        </a>
                    </div>
                </div>
            </div>
        `;
    }
}

function addSampleDataIfEmpty() {
    const existingAssessments = JSON.parse(localStorage.getItem('jalSanchayAssessments') || '[]');
    
    // Add sample data only if no assessments exist
    if (existingAssessments.length === 0) {
        const sampleAssessments = [
            {
                id: 'sample-001',
                timestamp: new Date(Date.now() - 86400000).toISOString(), // Yesterday
                propertyData: {
                    propertyName: 'Sample Residential Property',
                    propertyType: 'residential',
                    location: 'Mumbai, Maharashtra',
                    roofArea: 150,
                    familySize: 4,
                    currentWaterSource: 'municipal',
                    currentWaterCost: 800,
                    budget: 50000,
                    soilType: 'clay',
                    groundwaterLevel: 15,
                    rainfallData: 2400
                },
                harvestingPotential: {
                    annual: 216000,
                    daily: 592,
                    seasonal: {
                        monsoon: 0.75,
                        postMonsoon: 0.15,
                        winter: 0.05,
                        summer: 0.05
                    },
                    efficiency: 0.75
                },
                storageRequirements: {
                    recommended: 5000,
                    minimum: 2000,
                    tankType: 'Underground concrete',
                    pumpRequired: true
                },
                costAnalysis: {
                    initialCost: 45000,
                    annualMaintenance: 2500,
                    paybackPeriod: 3.2,
                    annualSavings: 12000
                },
                environmentalImpact: {
                    carbonReduction: 480,
                    waterSaved: 216000,
                    groundwaterRecharge: 108000
                },
                feasibility: {
                    overall: 85,
                    factors: ['Good rainfall', 'Adequate roof area', 'Budget sufficient'],
                    risks: ['Monsoon dependency']
                },
                optimalSystem: {
                    name: 'Hybrid System',
                    type: 'hybrid',
                    components: ['Storage tank', 'Recharge well', 'First flush diverter']
                }
            },
            {
                id: 'sample-002',
                timestamp: new Date(Date.now() - 259200000).toISOString(), // 3 days ago
                propertyData: {
                    propertyName: 'Sample Commercial Building',
                    propertyType: 'commercial',
                    location: 'Delhi, India',
                    roofArea: 500,
                    familySize: 50,
                    currentWaterSource: 'borewell',
                    currentWaterCost: 5000,
                    budget: 200000,
                    soilType: 'sandy',
                    groundwaterLevel: 25,
                    rainfallData: 800
                },
                harvestingPotential: {
                    annual: 300000,
                    daily: 822,
                    seasonal: {
                        monsoon: 0.65,
                        postMonsoon: 0.20,
                        winter: 0.10,
                        summer: 0.05
                    },
                    efficiency: 0.70
                },
                storageRequirements: {
                    recommended: 15000,
                    minimum: 8000,
                    tankType: 'Modular plastic',
                    pumpRequired: true
                },
                costAnalysis: {
                    initialCost: 180000,
                    annualMaintenance: 8000,
                    paybackPeriod: 4.5,
                    annualSavings: 35000
                },
                environmentalImpact: {
                    carbonReduction: 1200,
                    waterSaved: 300000,
                    groundwaterRecharge: 200000
                },
                feasibility: {
                    overall: 78,
                    factors: ['Large roof area', 'Good budget', 'High water usage'],
                    risks: ['Low rainfall area', 'Maintenance complexity']
                },
                optimalSystem: {
                    name: 'Storage System',
                    type: 'storage',
                    components: ['Large storage tanks', 'Pump system', 'Filtration unit']
                }
            }
        ];
        
        localStorage.setItem('jalSanchayAssessments', JSON.stringify(sampleAssessments));
        console.log('Sample assessment data added for testing');
        
        // Load the sample data immediately
        loadAssessmentHistory();
    }
}

// Export for testing
window.JalSanchayDashboard = {
    loadAssessment,
    switchToSection,
    resetForm: window.resetForm
};
