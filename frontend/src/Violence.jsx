import React, { useRef, useEffect, useState, useCallback } from 'react';

const ViolenceDetectionApp = () => {
    // Refs
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const detectionCanvasRef = useRef(null);
    const wsRef = useRef(null);

    // State management
    const [isConnected, setIsConnected] = useState(false);
    const [detectionResult, setDetectionResult] = useState(null);
    const [incidentRecords, setIncidentRecords] = useState([]);
    const [statistics, setStatistics] = useState({});
    const [modelInfo, setModelInfo] = useState({});
    const [activeIncidents, setActiveIncidents] = useState([]);
    const [riskAssessment, setRiskAssessment] = useState({});
    
    // Camera and detection state
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [isDetectionActive, setIsDetectionActive] = useState(false);
    const [error, setError] = useState(null);
    const [confidenceThreshold, setConfidenceThreshold] = useState(0.4);
    
    // Settings
    const [saveIncidents, setSaveIncidents] = useState(true);
    const [detectionInterval, setDetectionInterval] = useState(2000);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(true);

    // Initialize camera
    const initCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: 1280, 
                    height: 720,
                    facingMode: 'environment'
                } 
            });
            
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setIsCameraActive(true);
                setError(null);
            }
        } catch (error) {
            console.error('Error accessing camera:', error);
            setError('Failed to access camera. Please check permissions.');
        }
    };

    // Stop camera
    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
            setIsCameraActive(false);
            setIsDetectionActive(false);
        }
    };

    // Initialize WebSocket connection
    const initWebSocket = () => {
        wsRef.current = new WebSocket('ws://localhost:8004/ws/violence-detection');
        
        wsRef.current.onopen = () => {
            console.log('Violence detection WebSocket connected');
            setIsConnected(true);
        };
        
        wsRef.current.onmessage = (event) => {
            const result = JSON.parse(event.data);
            setDetectionResult(result);
            
            if (result.detections && result.detections.length > 0) {
                drawDetections(result.detections);
            } else {
                clearDetectionCanvas();
            }
            
            if (result.alert_level && result.alert_level !== 'none') {
                fetchIncidentRecords();
                fetchStatistics();
                fetchActiveIncidents();
                fetchRiskAssessment();
            }
        };
        
        wsRef.current.onclose = () => {
            console.log('Violence detection WebSocket disconnected');
            setIsConnected(false);
        };

        wsRef.current.onerror = (error) => {
            console.error('Violence detection WebSocket error:', error);
            setError('WebSocket connection failed');
        };
    };

    // Draw detection bounding boxes
    const drawDetections = (detections) => {
        const canvas = detectionCanvasRef.current;
        const video = videoRef.current;
        
        if (!canvas || !video) return;
        
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        detections.forEach(detection => {
            const [x1, y1, x2, y2] = detection.bbox;
            const width = x2 - x1;
            const height = y2 - y1;
            
            // Violence detection uses red color
            const color = '#FF4D4D';
            const backgroundColor = 'rgba(255, 77, 77, 0.2)';
            
            // Draw filled rectangle
            ctx.fillStyle = backgroundColor;
            ctx.fillRect(x1, y1, width, height);
            
            // Draw border
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.strokeRect(x1, y1, width, height);
            
            // Draw label background
            const label = `VIOLENCE: ${(detection.confidence * 100).toFixed(1)}%`;
            ctx.font = 'bold 16px Inter';
            const textMetrics = ctx.measureText(label);
            const textHeight = 20;
            
            ctx.fillStyle = color;
            ctx.fillRect(x1, y1 - textHeight - 5, textMetrics.width + 10, textHeight + 5);
            
            // Draw label text
            ctx.fillStyle = 'white';
            ctx.fillText(label, x1 + 5, y1 - 8);
            
            // Draw severity score if available
            if (detection.severity_score) {
                const severityLabel = `SEVERITY: ${detection.severity_score.toFixed(0)}%`;
                ctx.fillStyle = color;
                ctx.fillRect(x1, y1 - textHeight * 2 - 10, textMetrics.width + 10, textHeight + 5);
                ctx.fillStyle = 'white';
                ctx.fillText(severityLabel, x1 + 5, y1 - textHeight - 13);
            }
        });
    };

    // Clear detection canvas
    const clearDetectionCanvas = () => {
        const canvas = detectionCanvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    };

    // Capture and send frame for detection
    const captureAndSend = useCallback(() => {
        if (!videoRef.current || !canvasRef.current || !isCameraActive || !isDetectionActive) return;
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const ctx = canvas.getContext('2d');
        
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        const frameData = {
            image: imageData,
            save_incidents: saveIncidents,
            timestamp: Date.now()
        };
        
        wsRef.current.send(JSON.stringify(frameData));
    }, [isCameraActive, isDetectionActive, saveIncidents]);

    // Fetch incident records
    const fetchIncidentRecords = async () => {
        try {
            const response = await fetch('http://localhost:8004/incidents/list?limit=20');
            const records = await response.json();
            setIncidentRecords(records);
        } catch (error) {
            console.error('Error fetching incident records:', error);
        }
    };

    // Fetch statistics
    const fetchStatistics = async () => {
        try {
            const response = await fetch('http://localhost:8004/incidents/statistics');
            const stats = await response.json();
            setStatistics(stats);
        } catch (error) {
            console.error('Error fetching statistics:', error);
        }
    };

    // Fetch active incidents
    const fetchActiveIncidents = async () => {
        try {
            const response = await fetch('http://localhost:8004/incidents/active');
            const incidents = await response.json();
            setActiveIncidents(incidents.active_incidents || []);
        } catch (error) {
            console.error('Error fetching active incidents:', error);
        }
    };

    // Fetch risk assessment
    const fetchRiskAssessment = async () => {
        try {
            const response = await fetch('http://localhost:8004/incidents/risk-assessment');
            const assessment = await response.json();
            setRiskAssessment(assessment);
        } catch (error) {
            console.error('Error fetching risk assessment:', error);
        }
    };

    // Fetch model information
    const fetchModelInfo = async () => {
        try {
            const response = await fetch('http://localhost:8004/model/info');
            const info = await response.json();
            setModelInfo(info);
            setConfidenceThreshold(info.confidence_threshold || 0.4);
        } catch (error) {
            console.error('Error fetching model info:', error);
        }
    };

    // Update confidence threshold
    const updateConfidenceThreshold = async (newThreshold) => {
        try {
            await fetch(`http://localhost:8004/model/confidence?threshold=${newThreshold}`, {
                method: 'PUT'
            });
            setConfidenceThreshold(newThreshold);
        } catch (error) {
            console.error('Error updating confidence threshold:', error);
        }
    };

    // Clear incident records
    const clearIncidentRecords = async () => {
        try {
            await fetch('http://localhost:8004/incidents/clear', { method: 'DELETE' });
            setIncidentRecords([]);
            setStatistics({});
        } catch (error) {
            console.error('Error clearing incident records:', error);
        }
    };

    // Resolve incident
    const resolveIncident = async (incidentId) => {
        try {
            await fetch(`http://localhost:8004/incidents/${incidentId}/resolve`, {
                method: 'PUT'
            });
            fetchIncidentRecords();
            fetchActiveIncidents();
        } catch (error) {
            console.error('Error resolving incident:', error);
        }
    };

    // Escalate incident
    const escalateIncident = async (incidentId) => {
        try {
            await fetch(`http://localhost:8004/incidents/${incidentId}/escalate`, {
                method: 'PUT'
            });
            fetchIncidentRecords();
            fetchActiveIncidents();
        } catch (error) {
            console.error('Error escalating incident:', error);
        }
    };

    // Toggle detection
    const toggleDetection = () => {
        if (!isCameraActive) {
            alert('Please start the camera first');
            return;
        }
        setIsDetectionActive(!isDetectionActive);
        if (!isDetectionActive) {
            clearDetectionCanvas();
        }
    };

    // Get alert level styling
    const getAlertLevelClass = (level) => {
        switch (level) {
            case 'critical': return 'bg-red-100 text-red-800 border-red-200';
            case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
            case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'low': return 'bg-blue-100 text-blue-800 border-blue-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    // Get threat level styling
    const getThreatLevelClass = (level) => {
        switch (level) {
            case 'extreme': return 'bg-red-100 text-red-800 border-red-200';
            case 'severe': return 'bg-orange-100 text-orange-800 border-orange-200';
            case 'moderate': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'potential': return 'bg-blue-100 text-blue-800 border-blue-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    // Get risk level styling
    const getRiskLevelClass = (level) => {
        switch (level) {
            case 'critical': return 'bg-red-600 text-white';
            case 'high': return 'bg-orange-500 text-white';
            case 'medium': return 'bg-yellow-500 text-gray-800';
            case 'low': return 'bg-blue-500 text-white';
            default: return 'bg-gray-500 text-white';
        }
    };

    // Effects
    useEffect(() => {
        initWebSocket();
        fetchIncidentRecords();
        fetchStatistics();
        fetchModelInfo();
        fetchActiveIncidents();
        fetchRiskAssessment();

        return () => {
            stopCamera();
            if (wsRef.current) wsRef.current.close();
        };
    }, []);

    useEffect(() => {
        let intervalId;

        if (isDetectionActive && isConnected) {
            intervalId = setInterval(captureAndSend, detectionInterval);
        }

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [isDetectionActive, isConnected, captureAndSend, detectionInterval]);

    return (
        <div className="flex h-screen bg-gray-50 font-sans">
            {/* Sidebar */}
            <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-indigo-800 text-white transition-all duration-300 flex flex-col`}>
                <div className="p-4 flex items-center justify-between border-b border-indigo-700">
                    {sidebarOpen ? (
                        <h1 className="text-xl font-bold">SafeGuard AI</h1>
                    ) : (
                        <span className="text-2xl">🛡️</span>
                    )}
                    <button 
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="p-1 rounded-full hover:bg-indigo-700"
                    >
                        {sidebarOpen ? '◀' : '▶'}
                    </button>
                </div>
                
                <nav className="flex-1 p-4 space-y-2">
                    <button 
                        onClick={() => setActiveTab('dashboard')}
                        className={`w-full flex items-center p-3 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-indigo-600' : 'hover:bg-indigo-700'}`}
                    >
                        <span className="mr-3">📊</span>
                        {sidebarOpen && <span>Dashboard</span>}
                    </button>
                    <button 
                        onClick={() => setActiveTab('detection')}
                        className={`w-full flex items-center p-3 rounded-lg transition-colors ${activeTab === 'detection' ? 'bg-indigo-600' : 'hover:bg-indigo-700'}`}
                    >
                        <span className="mr-3">👊</span>
                        {sidebarOpen && <span>Live Detection</span>}
                    </button>
                    <button 
                        onClick={() => setActiveTab('incidents')}
                        className={`w-full flex items-center p-3 rounded-lg transition-colors ${activeTab === 'incidents' ? 'bg-indigo-600' : 'hover:bg-indigo-700'}`}
                    >
                        <span className="mr-3">🚨</span>
                        {sidebarOpen && <span>Incidents</span>}
                    </button>
                    <button 
                        onClick={() => setActiveTab('risk')}
                        className={`w-full flex items-center p-3 rounded-lg transition-colors ${activeTab === 'risk' ? 'bg-indigo-600' : 'hover:bg-indigo-700'}`}
                    >
                        <span className="mr-3">⚠️</span>
                        {sidebarOpen && <span>Risk Assessment</span>}
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`w-full flex items-center p-3 rounded-lg transition-colors ${activeTab === 'settings' ? 'bg-indigo-600' : 'hover:bg-indigo-700'}`}
                    >
                        <span className="mr-3">⚙️</span>
                        {sidebarOpen && <span>Settings</span>}
                    </button>
                </nav>
                
                <div className="p-4 border-t border-indigo-700">
                    <div className={`flex items-center ${sidebarOpen ? 'justify-between' : 'justify-center'}`}>
                        {sidebarOpen && (
                            <div className="text-sm">
                                <p>Status: <span className={isConnected ? "text-green-400" : "text-red-400"}>
                                    {isConnected ? 'Connected' : 'Disconnected'}
                                </span></p>
                                <p>Version: 1.0.0</p>
                            </div>
                        )}
                        <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center">
                            👤
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <header className="bg-white shadow-sm z-10">
                    <div className="flex items-center justify-between p-4">
                        <h2 className="text-xl font-semibold text-gray-800">
                            {activeTab === 'dashboard' && 'Security Dashboard'}
                            {activeTab === 'detection' && 'Live Violence Detection'}
                            {activeTab === 'incidents' && 'Incident Management'}
                            {activeTab === 'risk' && 'Risk Assessment'}
                            {activeTab === 'settings' && 'System Settings'}
                        </h2>
                        
                        <div className="flex items-center space-x-4">
                            {detectionResult && (
                                <div className={`px-3 py-1 rounded-full text-sm font-medium ${getAlertLevelClass(detectionResult.alert_level)}`}>
                                    {detectionResult.alert_level.toUpperCase()} ALERT
                                </div>
                            )}
                            <div className={`flex items-center ${isConnected ? 'text-green-500' : 'text-red-500'}`}>
                                <span className="w-2 h-2 rounded-full mr-2 bg-current"></span>
                                <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Content Area */}
                <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
                    {error && (
                        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded">
                            <p>{error}</p>
                        </div>
                    )}

                    {activeTab === 'dashboard' && (
                        <div className="space-y-6">
                            {/* Emergency Status Banner */}
                            {riskAssessment.overall_risk_level === 'critical' && (
                                <div className="bg-red-600 text-white p-4 rounded-lg shadow-lg animate-pulse">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <span className="text-2xl">🚨</span>
                                            <div>
                                                <h3 className="font-bold text-lg">EMERGENCY SITUATION</h3>
                                                <p className="text-sm">Immediate response required - {riskAssessment.recommendations[0]}</p>
                                            </div>
                                        </div>
                                        <button className="px-4 py-2 bg-white text-red-600 rounded-lg font-bold hover:bg-gray-100">
                                            ACKNOWLEDGE
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Stats Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-red-500">
                                    <h3 className="text-gray-500 text-sm font-medium">Active Incidents</h3>
                                    <p className="text-3xl font-bold text-gray-900 mt-2">
                                        {activeIncidents.length}
                                    </p>
                                    <div className="mt-4 flex space-x-2">
                                        {activeIncidents.length > 0 && (
                                            <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                                                {activeIncidents.filter(i => i.urgency === 'critical').length} Critical
                                            </span>
                                        )}
                                        <span className="bg-orange-100 text-orange-800 text-xs px-2 py-1 rounded">
                                            {statistics.high_severity_incidents || 0} High
                                        </span>
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-orange-500">
                                    <h3 className="text-gray-500 text-sm font-medium">Today's Incidents</h3>
                                    <p className="text-3xl font-bold text-gray-900 mt-2">
                                        {statistics.incidents_today || 0}
                                    </p>
                                    <div className="mt-4 flex space-x-2">
                                        <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded">
                                            {statistics.escalated_incidents || 0} Escalated
                                        </span>
                                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                                            {statistics.resolved_incidents || 0} Resolved
                                        </span>
                                    </div>
                                </div>
                                
                                <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-blue-500">
                                    <h3 className="text-gray-500 text-sm font-medium">Risk Level</h3>
                                    <div className="mt-2 flex items-center">
                                        <span className={`text-xl font-bold px-3 py-1 rounded-full ${getRiskLevelClass(riskAssessment.overall_risk_level || 'low')}`}>
                                            {(riskAssessment.overall_risk_level || 'low').toUpperCase()}
                                        </span>
                                        <span className="ml-3 text-gray-900">
                                            {riskAssessment.alert_status ? riskAssessment.alert_status.replace(/_/g, ' ') : 'Normal operations'}
                                        </span>
                                    </div>
                                    <div className="mt-3 text-sm text-gray-600">
                                        {riskAssessment.recommendations && riskAssessment.recommendations.length > 0 ? (
                                            riskAssessment.recommendations[0]
                                        ) : 'No active threats detected'}
                                    </div>
                                </div>
                            </div>
                            
                            {/* Live Feed Preview */}
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                                    <h3 className="font-medium text-gray-900">Live Detection Preview</h3>
                                    <div className="flex space-x-2">
                                        {!isCameraActive ? (
                                            <button 
                                                onClick={initCamera}
                                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                                            >
                                                Start Camera
                                            </button>
                                        ) : (
                                            <button 
                                                onClick={stopCamera}
                                                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                                            >
                                                Stop Camera
                                            </button>
                                        )}
                                        
                                        <button 
                                            onClick={toggleDetection} 
                                            className={`px-4 py-2 rounded-lg transition-colors ${isDetectionActive ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-green-600 text-white hover:bg-green-700'}`}
                                            disabled={!isCameraActive}
                                        >
                                            {isDetectionActive ? '⏸️ Stop Detection' : '▶️ Start Detection'}
                                        </button>
                                    </div>
                                </div>
                                <div className="relative bg-black">
                                    <video 
                                        ref={videoRef} 
                                        autoPlay 
                                        muted 
                                        playsInline
                                        className="w-full h-auto max-h-96 object-contain"
                                    />
                                    <canvas 
                                        ref={detectionCanvasRef}
                                        className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
                                    />
                                    <canvas 
                                        ref={canvasRef} 
                                        style={{ display: 'none' }} 
                                    />
                                    
                                    {detectionResult && detectionResult.total_detections > 0 && (
                                        <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 text-white px-3 py-2 rounded-lg">
                                            <div className="flex space-x-4">
                                                <span>👊 Violence: {detectionResult.total_detections}</span>
                                                <span>⚠️ Alert: {detectionResult.alert_level.toUpperCase()}</span>
                                                <span>⏱️ {detectionResult.processing_time?.toFixed(2)}s</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            {/* Active Incidents */}
                            {activeIncidents.length > 0 && (
                                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                    <div className="p-4 border-b border-gray-200">
                                        <h3 className="font-medium text-gray-900">Active Incidents</h3>
                                    </div>
                                    <div className="divide-y divide-gray-200">
                                        {activeIncidents.map((incident, index) => (
                                            <div key={index} className="p-4 hover:bg-gray-50 transition-colors">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="flex items-center space-x-2">
                                                            <span className={`font-medium ${incident.urgency === 'critical' ? 'text-red-600' : incident.urgency === 'high' ? 'text-orange-600' : 'text-yellow-600'}`}>
                                                                {incident.area_id} - {incident.urgency.toUpperCase()}
                                                            </span>
                                                            <span className="text-sm text-gray-600">
                                                                {Math.floor(incident.duration / 60)}m {Math.floor(incident.duration % 60)}s
                                                            </span>
                                                        </div>
                                                        <div className="mt-1 flex space-x-4 text-sm">
                                                            <span>Detections: {incident.detection_count}</span>
                                                            <span>Max Confidence: {(incident.max_confidence * 100).toFixed(1)}%</span>
                                                            {incident.escalated && (
                                                                <span className="text-red-600 font-medium">ESCALATED</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex space-x-2">
                                                        <button 
                                                            onClick={() => resolveIncident(incident.incident_id)}
                                                            className="px-3 py-1 bg-green-100 text-green-800 rounded-lg text-sm hover:bg-green-200"
                                                        >
                                                            Resolve
                                                        </button>
                                                        {!incident.escalated && (
                                                            <button 
                                                                onClick={() => escalateIncident(incident.incident_id)}
                                                                className="px-3 py-1 bg-red-100 text-red-800 rounded-lg text-sm hover:bg-red-200"
                                                            >
                                                                Escalate
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {/* Recent Incidents */}
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                                    <h3 className="font-medium text-gray-900">Recent Incidents</h3>
                                    <button 
                                        onClick={clearIncidentRecords}
                                        className="px-3 py-1 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                                    >
                                        Clear Records
                                    </button>
                                </div>
                                <div className="divide-y divide-gray-200">
                                    {incidentRecords.length === 0 ? (
                                        <div className="p-8 text-center text-gray-500">
                                            <p>No incidents detected yet</p>
                                        </div>
                                    ) : (
                                        incidentRecords.map((record, index) => (
                                            <div key={index} className={`p-4 ${getAlertLevelClass(record.severity_level)} border-l-4 ${record.severity_level === 'critical' ? 'border-red-500' : record.severity_level === 'high' ? 'border-orange-500' : 'border-yellow-500'}`}>
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="flex items-center space-x-2">
                                                            <span className="font-medium">{record.severity_level.toUpperCase()} INCIDENT</span>
                                                            <span className="text-sm text-gray-600">{new Date(record.timestamp).toLocaleString()}</span>
                                                        </div>
                                                        <div className="mt-1 flex space-x-4 text-sm">
                                                            <span>Detections: {record.detection_count}</span>
                                                            <span>Max Confidence: {(record.highest_confidence * 100).toFixed(1)}%</span>
                                                            <span className={`${getThreatLevelClass(record.threat_assessment)} px-2 rounded-full`}>
                                                                {record.threat_assessment.toUpperCase()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    {record.image_path && (
                                                        <button className="text-xs bg-white bg-opacity-30 px-2 py-1 rounded hover:bg-opacity-50 transition-colors">
                                                            View Evidence
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'detection' && (
                        <div className="space-y-6">
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200">
                                    <h3 className="font-medium text-gray-900">Live Violence Detection</h3>
                                </div>
                                <div className="p-6">
                                    <div className="relative bg-black rounded-lg overflow-hidden">
                                        <video 
                                            ref={videoRef} 
                                            autoPlay 
                                            muted 
                                            playsInline
                                            className="w-full h-auto max-h-[70vh] object-contain"
                                        />
                                        <canvas 
                                            ref={detectionCanvasRef}
                                            className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
                                        />
                                        <canvas 
                                            ref={canvasRef} 
                                            style={{ display: 'none' }} 
                                        />
                                        
                                        {detectionResult && detectionResult.total_detections > 0 && (
                                            <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 text-white px-3 py-2 rounded-lg">
                                                <div className="flex space-x-4">
                                                    <span>👊 Violence: {detectionResult.total_detections}</span>
                                                    <span>⚠️ Alert: {detectionResult.alert_level.toUpperCase()}</span>
                                                    <span>⏱️ {detectionResult.processing_time?.toFixed(2)}s</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="bg-gray-50 p-4 rounded-lg">
                                            <h4 className="font-medium text-gray-900 mb-4">Camera Controls</h4>
                                            <div className="flex space-x-3">
                                                {!isCameraActive ? (
                                                    <button 
                                                        onClick={initCamera}
                                                        className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                                                    >
                                                        Start Camera
                                                    </button>
                                                ) : (
                                                    <button 
                                                        onClick={stopCamera}
                                                        className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                                                    >
                                                        Stop Camera
                                                    </button>
                                                )}
                                                
                                                <button 
                                                    onClick={toggleDetection} 
                                                    className={`flex-1 px-4 py-2 rounded-lg transition-colors ${isDetectionActive ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-green-600 text-white hover:bg-green-700'}`}
                                                    disabled={!isCameraActive}
                                                >
                                                    {isDetectionActive ? 'Stop Detection' : 'Start Detection'}
                                                </button>
                                            </div>
                                        </div>
                                        
                                        <div className="bg-gray-50 p-4 rounded-lg">
                                            <h4 className="font-medium text-gray-900 mb-4">Detection Settings</h4>
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Confidence Threshold: {confidenceThreshold}
                                                    </label>
                                                    <input
                                                        type="range"
                                                        min="0.1"
                                                        max="0.9"
                                                        step="0.1"
                                                        value={confidenceThreshold}
                                                        onChange={(e) => updateConfidenceThreshold(parseFloat(e.target.value))}
                                                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                                    />
                                                </div>
                                                
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Detection Interval
                                                    </label>
                                                    <select 
                                                        value={detectionInterval} 
                                                        onChange={(e) => setDetectionInterval(parseInt(e.target.value))}
                                                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                                    >
                                                        <option value={1000}>1 second</option>
                                                        <option value={2000}>2 seconds</option>
                                                        <option value={3000}>3 seconds</option>
                                                        <option value={5000}>5 seconds</option>
                                                    </select>
                                                </div>
                                                
                                                <div className="flex items-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={saveIncidents}
                                                        onChange={(e) => setSaveIncidents(e.target.checked)}
                                                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                    />
                                                    <label className="ml-2 block text-sm text-gray-700">
                                                        Save Incident Evidence
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200">
                                    <h3 className="font-medium text-gray-900">Model Information</h3>
                                </div>
                                <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-500">Model</p>
                                        <p className="font-medium">YOLOv8</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-500">Classes</p>
                                        <p className="font-medium">
                                            {modelInfo.classes ? Object.values(modelInfo.classes).join(', ') : 'Violence'}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-500">Device</p>
                                        <p className="font-medium">{modelInfo.device || 'CPU'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'incidents' && (
                        <div className="space-y-6">
                            {/* Incident Statistics */}
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200">
                                    <h3 className="font-medium text-gray-900">Incident Statistics</h3>
                                </div>
                                <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-500">Total Incidents</p>
                                        <p className="text-2xl font-bold">{statistics.total_incidents || 0}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-500">Critical</p>
                                        <p className="text-2xl font-bold text-red-600">{statistics.critical_incidents || 0}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-500">High Severity</p>
                                        <p className="text-2xl font-bold text-orange-600">{statistics.high_severity_incidents || 0}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-500">Escalated</p>
                                        <p className="text-2xl font-bold text-yellow-600">{statistics.escalated_incidents || 0}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Incident List */}
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                                    <h3 className="font-medium text-gray-900">Incident History</h3>
                                    <div className="flex space-x-2">
                                        <button 
                                            onClick={fetchIncidentRecords}
                                            className="px-3 py-1 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                                        >
                                            Refresh
                                        </button>
                                        <button 
                                            onClick={clearIncidentRecords}
                                            className="px-3 py-1 bg-red-100 text-red-800 rounded-lg hover:bg-red-200 transition-colors text-sm"
                                        >
                                            Clear All
                                        </button>
                                    </div>
                                </div>
                                <div className="divide-y divide-gray-200">
                                    {incidentRecords.length === 0 ? (
                                        <div className="p-8 text-center text-gray-500">
                                            <p>No incidents detected yet</p>
                                        </div>
                                    ) : (
                                        incidentRecords.map((record, index) => (
                                            <div key={index} className={`p-4 ${getAlertLevelClass(record.severity_level)} border-l-4 ${record.severity_level === 'critical' ? 'border-red-500' : record.severity_level === 'high' ? 'border-orange-500' : 'border-yellow-500'}`}>
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="flex items-center space-x-2">
                                                            <span className="font-medium">{record.severity_level.toUpperCase()} INCIDENT</span>
                                                            <span className="text-sm text-gray-600">{new Date(record.timestamp).toLocaleString()}</span>
                                                        </div>
                                                        <div className="mt-1 flex space-x-4 text-sm">
                                                            <span>Detections: {record.detection_count}</span>
                                                            <span>Max Confidence: {(record.highest_confidence * 100).toFixed(1)}%</span>
                                                            <span className={`${getThreatLevelClass(record.threat_assessment)} px-2 rounded-full`}>
                                                                {record.threat_assessment.toUpperCase()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex space-x-2">
                                                        {record.image_path && (
                                                            <button className="text-xs bg-white bg-opacity-30 px-2 py-1 rounded hover:bg-opacity-50 transition-colors">
                                                                View Evidence
                                                            </button>
                                                        )}
                                                        {!record.resolved && (
                                                            <button 
                                                                onClick={() => resolveIncident(record.incident_id)}
                                                                className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded hover:bg-green-200 transition-colors"
                                                            >
                                                                Resolve
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'risk' && (
                        <div className="space-y-6">
                            {/* Risk Assessment Summary */}
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200">
                                    <h3 className="font-medium text-gray-900">Current Risk Assessment</h3>
                                </div>
                                <div className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="flex items-center space-x-4">
                                                <span className={`text-2xl font-bold px-4 py-2 rounded-full ${getRiskLevelClass(riskAssessment.overall_risk_level || 'low')}`}>
                                                    {(riskAssessment.overall_risk_level || 'low').toUpperCase()}
                                                </span>
                                                <div>
                                                    <h4 className="text-lg font-medium">
                                                        {riskAssessment.alert_status ? riskAssessment.alert_status.replace(/_/g, ' ') : 'Normal operations'}
                                                    </h4>
                                                    <p className="text-sm text-gray-600">
                                                        Risk Score: {riskAssessment.risk_score || 0}/100
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            {riskAssessment.risk_factors && riskAssessment.risk_factors.length > 0 && (
                                                <div className="mt-4">
                                                    <h5 className="text-sm font-medium text-gray-700">Risk Factors:</h5>
                                                    <ul className="list-disc list-inside text-sm text-gray-600 mt-1">
                                                        {riskAssessment.risk_factors.map((factor, index) => (
                                                            <li key={index}>{factor}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                        
                                        <div className="bg-gray-50 p-4 rounded-lg min-w-[200px]">
                                            <h5 className="text-sm font-medium text-gray-700 mb-2">Recommendations</h5>
                                            {riskAssessment.recommendations && riskAssessment.recommendations.length > 0 ? (
                                                <ul className="list-disc list-inside text-sm text-gray-600">
                                                    {riskAssessment.recommendations.slice(0, 3).map((rec, index) => (
                                                        <li key={index}>{rec}</li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="text-sm text-gray-600">No specific recommendations</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Threat Distribution */}
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="p-4 border-b border-gray-200">
                                    <h3 className="font-medium text-gray-900">Threat Distribution</h3>
                                </div>
                                <div className="p-6">
                                    {statistics.threat_distribution ? (
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                            {Object.entries(statistics.threat_distribution).map(([threat, count]) => (
                                                <div key={threat} className={`p-3 rounded-lg ${getThreatLevelClass(threat)}`}>
                                                    <p className="text-sm font-medium">{threat.toUpperCase()}</p>
                                                    <p className="text-xl font-bold">{count}</p>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-gray-500">No threat data available</p>
                                    )}
                                </div>
                            </div>
                            
                            {/* Active Incidents */}
                            {activeIncidents.length > 0 && (
                                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                    <div className="p-4 border-b border-gray-200">
                                        <h3 className="font-medium text-gray-900">Active Incidents</h3>
                                    </div>
                                    <div className="p-6">
                                        <div className="space-y-3">
                                            {activeIncidents.map((incident, index) => (
                                                <div key={index} className="p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                                                    <div className="flex justify-between items-center">
                                                        <div>
                                                            <div className="flex items-center space-x-2">
                                                                <span className={`font-medium ${incident.urgency === 'critical' ? 'text-red-600' : 'text-orange-600'}`}>
                                                                    {incident.area_id}
                                                                </span>
                                                                <span className="text-sm text-gray-600">
                                                                    {Math.floor(incident.duration / 60)}m {Math.floor(incident.duration % 60)}s
                                                                </span>
                                                            </div>
                                                            <div className="mt-1 text-sm text-gray-600">
                                                                Confidence: {(incident.max_confidence * 100).toFixed(1)}%
                                                            </div>
                                                        </div>
                                                        <div className="flex space-x-2">
                                                            <button 
                                                                onClick={() => resolveIncident(incident.incident_id)}
                                                                className="px-3 py-1 bg-green-100 text-green-800 rounded-lg text-sm hover:bg-green-200"
                                                            >
                                                                Resolve
                                                            </button>
                                                            {!incident.escalated && (
                                                                <button 
                                                                    onClick={() => escalateIncident(incident.incident_id)}
                                                                    className="px-3 py-1 bg-red-100 text-red-800 rounded-lg text-sm hover:bg-red-200"
                                                                >
                                                                    Escalate
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'settings' && (
                        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                            <div className="p-4 border-b border-gray-200">
                                <h3 className="font-medium text-gray-900">System Settings</h3>
                            </div>
                            <div className="p-6 space-y-6">
                                <div className="space-y-4">
                                    <h4 className="font-medium text-gray-900">Detection Parameters</h4>
                                    
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Confidence Threshold: {confidenceThreshold}
                                        </label>
                                        <input
                                            type="range"
                                            min="0.1"
                                            max="0.9"
                                            step="0.1"
                                            value={confidenceThreshold}
                                            onChange={(e) => updateConfidenceThreshold(parseFloat(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                        />
                                    </div>
                                    
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Detection Interval
                                        </label>
                                        <select 
                                            value={detectionInterval} 
                                            onChange={(e) => setDetectionInterval(parseInt(e.target.value))}
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                        >
                                            <option value={1000}>1 second</option>
                                            <option value={2000}>2 seconds</option>
                                            <option value={3000}>3 seconds</option>
                                            <option value={5000}>5 seconds</option>
                                        </select>
                                    </div>
                                    
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={saveIncidents}
                                            onChange={(e) => setSaveIncidents(e.target.checked)}
                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                        />
                                        <label className="ml-2 block text-sm text-gray-700">
                                            Save Incident Evidence
                                        </label>
                                    </div>
                                </div>
                                
                                <div className="space-y-4">
                                    <h4 className="font-medium text-gray-900">System Information</h4>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="bg-gray-50 p-4 rounded-lg">
                                            <p className="text-sm text-gray-500">Model</p>
                                            <p className="font-medium">YOLOv8</p>
                                        </div>
                                        <div className="bg-gray-50 p-4 rounded-lg">
                                            <p className="text-sm text-gray-500">Classes</p>
                                            <p className="font-medium">
                                                {modelInfo.classes ? Object.values(modelInfo.classes).join(', ') : 'Violence'}
                                            </p>
                                        </div>
                                        <div className="bg-gray-50 p-4 rounded-lg">
                                            <p className="text-sm text-gray-500">Device</p>
                                            <p className="font-medium">{modelInfo.device || 'CPU'}</p>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="pt-4 border-t border-gray-200">
                                    <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                                        Save Settings
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>

            {/* Alert Sound */}
            {detectionResult && detectionResult.alert_level === 'critical' && (
                <audio autoPlay loop>
                    <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmMcBSOJ2vTBeSIMFHnI9N2QQggWZrNq" type="audio/wav" />
                </audio>
            )}
        </div>
    );
};

export default ViolenceDetectionApp;