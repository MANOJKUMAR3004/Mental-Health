import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';

const FireSmokeDetectionApp = () => {
    // Refs
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const detectionCanvasRef = useRef(null);
    const wsRef = useRef(null);

    // State management
    const [isConnected, setIsConnected] = useState(false);
    const [detectionResult, setDetectionResult] = useState(null);
    const [alertRecords, setAlertRecords] = useState([]);
    const [statistics, setStatistics] = useState({});
    const [modelInfo, setModelInfo] = useState({});
    
    // Camera and detection state
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [isDetectionActive, setIsDetectionActive] = useState(false);
    const [error, setError] = useState(null);
    const [confidenceThreshold, setConfidenceThreshold] = useState(0.5);
    
    // Settings
    const [saveAlerts, setSaveAlerts] = useState(true);
    const [detectionInterval, setDetectionInterval] = useState(2000);

    // Initialize camera
    const initCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: 640, 
                    height: 480,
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
        wsRef.current = new WebSocket('ws://localhost:8000/ws/detection');
        
        wsRef.current.onopen = () => {
            console.log('Detection WebSocket connected');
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
                fetchAlertRecords();
                fetchStatistics();
            }
        };
        
        wsRef.current.onclose = () => {
            console.log('Detection WebSocket disconnected');
            setIsConnected(false);
        };

        wsRef.current.onerror = (error) => {
            console.error('Detection WebSocket error:', error);
            setError('WebSocket connection failed');
        };
    };

    // Draw detection bounding boxes
    const drawDetections = (detections) => {
        const canvas = detectionCanvasRef.current;
        const video = videoRef.current;
        
        if (!canvas || !video) return;
        
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        detections.forEach(detection => {
            const [x1, y1, x2, y2] = detection.bbox;
            const width = x2 - x1;
            const height = y2 - y1;
            
            let color, backgroundColor;
            if (detection.class_name.toLowerCase() === 'fire') {
                color = '#FF0000';
                backgroundColor = 'rgba(255, 0, 0, 0.2)';
            } else if (detection.class_name.toLowerCase() === 'smoke') {
                color = '#FFFF00';
                backgroundColor = 'rgba(255, 255, 0, 0.2)';
            } else {
                color = '#00FF00';
                backgroundColor = 'rgba(0, 255, 0, 0.2)';
            }
            
            ctx.fillStyle = backgroundColor;
            ctx.fillRect(x1, y1, width, height);
            
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.strokeRect(x1, y1, width, height);
            
            const label = `${detection.class_name}: ${(detection.confidence * 100).toFixed(1)}%`;
            ctx.font = '16px Arial';
            const textMetrics = ctx.measureText(label);
            const textHeight = 20;
            
            ctx.fillStyle = color;
            ctx.fillRect(x1, y1 - textHeight - 5, textMetrics.width + 10, textHeight + 5);
            
            ctx.fillStyle = 'white';
            ctx.fillText(label, x1 + 5, y1 - 8);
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
        
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        const frameData = {
            image: imageData,
            save_alerts: saveAlerts,
            timestamp: Date.now()
        };
        
        wsRef.current.send(JSON.stringify(frameData));
    }, [isCameraActive, isDetectionActive, saveAlerts]);

    // Fetch alert records
    const fetchAlertRecords = async () => {
        try {
            const response = await fetch('http://localhost:8000/alerts/records');
            const records = await response.json();
            setAlertRecords(records.slice(-20));
        } catch (error) {
            console.error('Error fetching alert records:', error);
        }
    };

    // Fetch statistics
    const fetchStatistics = async () => {
        try {
            const response = await fetch('http://localhost:8000/alerts/statistics');
            const stats = await response.json();
            setStatistics(stats);
        } catch (error) {
            console.error('Error fetching statistics:', error);
        }
    };

    // Fetch model information
    const fetchModelInfo = async () => {
        try {
            const response = await fetch('http://localhost:8000/model/info');
            const info = await response.json();
            setModelInfo(info);
            setConfidenceThreshold(info.confidence_threshold || 0.5);
        } catch (error) {
            console.error('Error fetching model info:', error);
        }
    };

    // Update confidence threshold
    const updateConfidenceThreshold = async (newThreshold) => {
        try {
            await fetch(`http://localhost:8000/model/confidence?threshold=${newThreshold}`, {
                method: 'PUT'
            });
            setConfidenceThreshold(newThreshold);
        } catch (error) {
            console.error('Error updating confidence threshold:', error);
        }
    };

    // Clear alert records
    const clearAlertRecords = async () => {
        try {
            await fetch('http://localhost:8000/alerts/records', { method: 'DELETE' });
            setAlertRecords([]);
            setStatistics({});
        } catch (error) {
            console.error('Error clearing alert records:', error);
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
            case 'high': return 'bg-red-100 text-red-800 border-red-200';
            case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'low': return 'bg-blue-100 text-blue-800 border-blue-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    // Effects
    useEffect(() => {
        initWebSocket();
        fetchAlertRecords();
        fetchStatistics();
        fetchModelInfo();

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
        <div className="min-h-screen bg-gray-50">
            {/* Navigation */}
            <nav className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex">
                            <div className="flex-shrink-0 flex items-center">
                                <Link to="/" className="text-xl font-bold text-gray-900">
                                    AI Vision Dashboard
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Fire & Smoke Detection</h1>
                    <div className="flex items-center space-x-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {isConnected ? 'Connected' : 'Disconnected'}
                        </span>
                        {detectionResult && (
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getAlertLevelClass(detectionResult.alert_level)}`}>
                                Alert: {detectionResult.alert_level.toUpperCase()}
                            </span>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left column - Video feed and controls */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="relative pt-[75%] bg-black">
                                <video 
                                    ref={videoRef} 
                                    autoPlay 
                                    muted 
                                    playsInline
                                    className="absolute top-0 left-0 w-full h-full object-contain"
                                />
                                <canvas 
                                    ref={detectionCanvasRef}
                                    className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
                                />
                                <canvas 
                                    ref={canvasRef} 
                                    className="hidden" 
                                />
                                
                                {detectionResult && detectionResult.total_detections > 0 && (
                                    <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 text-white px-3 py-2 rounded-lg">
                                        <div className="flex space-x-4">
                                            <span>🔥 Fire: {detectionResult.detections.filter(d => d.class_name.toLowerCase() === 'fire').length}</span>
                                            <span>💨 Smoke: {detectionResult.detections.filter(d => d.class_name.toLowerCase() === 'smoke').length}</span>
                                            <span>⏱️ {detectionResult.processing_time?.toFixed(2)}s</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                            
                            <div className="p-4 bg-gray-50 border-t border-gray-200">
                                <div className="flex flex-wrap gap-3">
                                    {!isCameraActive ? (
                                        <button 
                                            onClick={initCamera}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                        >
                                            <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v8a2 2 0 01-2 2h-2a2 2 0 01-2-2V6z" />
                                            </svg>
                                            Start Camera
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={stopCamera}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                        >
                                            <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
                                            </svg>
                                            Stop Camera
                                        </button>
                                    )}
                                    
                                    <button 
                                        onClick={toggleDetection} 
                                        className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2 ${isDetectionActive ? 'bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500' : 'bg-green-600 hover:bg-green-700 focus:ring-green-500'}`}
                                        disabled={!isCameraActive}
                                    >
                                        {isDetectionActive ? (
                                            <>
                                                <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                                </svg>
                                                Stop Detection
                                            </>
                                        ) : (
                                            <>
                                                <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                                </svg>
                                                Start Detection
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Settings panel */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Detection Settings</h3>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                <div className="space-y-6">
                                    <div>
                                        <label htmlFor="confidenceThreshold" className="block text-sm font-medium text-gray-700">
                                            Confidence Threshold: {confidenceThreshold}
                                        </label>
                                        <input
                                            type="range"
                                            id="confidenceThreshold"
                                            min="0.1"
                                            max="0.9"
                                            step="0.1"
                                            value={confidenceThreshold}
                                            onChange={(e) => updateConfidenceThreshold(parseFloat(e.target.value))}
                                            className="mt-2 w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="detectionInterval" className="block text-sm font-medium text-gray-700">
                                            Detection Interval
                                        </label>
                                        <select
                                            id="detectionInterval"
                                            value={detectionInterval}
                                            onChange={(e) => setDetectionInterval(parseInt(e.target.value))}
                                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                                        >
                                            <option value={1000}>1 second</option>
                                            <option value={2000}>2 seconds</option>
                                            <option value={3000}>3 seconds</option>
                                            <option value={5000}>5 seconds</option>
                                        </select>
                                    </div>

                                    <div className="flex items-start">
                                        <div className="flex items-center h-5">
                                            <input
                                                id="saveAlerts"
                                                name="saveAlerts"
                                                type="checkbox"
                                                checked={saveAlerts}
                                                onChange={(e) => setSaveAlerts(e.target.checked)}
                                                className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
                                            />
                                        </div>
                                        <div className="ml-3 text-sm">
                                            <label htmlFor="saveAlerts" className="font-medium text-gray-700">
                                                Save Alert Images
                                            </label>
                                            <p className="text-gray-500">Save images when alerts are detected</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right column - Info panels */}
                    <div className="space-y-6">
                        {/* Model info */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Model Information</h3>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                <dl className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2">
                                    <div className="sm:col-span-1">
                                        <dt className="text-sm font-medium text-gray-500">Model</dt>
                                        <dd className="mt-1 text-sm text-gray-900">YOLOv8</dd>
                                    </div>
                                    <div className="sm:col-span-1">
                                        <dt className="text-sm font-medium text-gray-500">Classes</dt>
                                        <dd className="mt-1 text-sm text-gray-900">
                                            {modelInfo.classes ? Object.values(modelInfo.classes).join(', ') : 'Fire, Smoke'}
                                        </dd>
                                    </div>
                                    <div className="sm:col-span-1">
                                        <dt className="text-sm font-medium text-gray-500">Device</dt>
                                        <dd className="mt-1 text-sm text-gray-900">{modelInfo.device || 'CPU'}</dd>
                                    </div>
                                    <div className="sm:col-span-1">
                                        <dt className="text-sm font-medium text-gray-500">Confidence Threshold</dt>
                                        <dd className="mt-1 text-sm text-gray-900">{confidenceThreshold}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>

                        {/* Statistics */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Detection Statistics</h3>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-gray-500 truncate">Total Alerts</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-gray-900">{statistics.total_alerts || 0}</dd>
                                    </div>
                                    <div className="bg-red-50 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-red-500 truncate">Fire Alerts</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-red-900">{statistics.fire_alerts || 0}</dd>
                                    </div>
                                    <div className="bg-yellow-50 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-yellow-500 truncate">Smoke Alerts</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-yellow-900">{statistics.smoke_alerts || 0}</dd>
                                    </div>
                                    <div className="bg-red-100 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-red-800 truncate">High Alerts</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-red-900">{statistics.high_alerts || 0}</dd>
                                    </div>
                                    <div className="bg-yellow-100 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-yellow-800 truncate">Medium Alerts</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-yellow-900">{statistics.medium_alerts || 0}</dd>
                                    </div>
                                    <div className="bg-blue-100 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-blue-800 truncate">Low Alerts</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-blue-900">{statistics.low_alerts || 0}</dd>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Alert records */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200 flex justify-between items-center">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Alerts</h3>
                                <button 
                                    onClick={clearAlertRecords}
                                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                >
                                    Clear
                                </button>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                {alertRecords.length === 0 ? (
                                    <div className="text-center py-4">
                                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <h3 className="mt-2 text-sm font-medium text-gray-900">No alerts detected</h3>
                                        <p className="mt-1 text-sm text-gray-500">All systems are normal.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4 max-h-96 overflow-y-auto">
                                        {alertRecords.map((record, index) => (
                                            <div key={index} className={`p-4 rounded-lg border ${getAlertLevelClass(record.alert_level)}`}>
                                                <div className="flex justify-between items-start">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize">
                                                        {record.alert_level}
                                                    </span>
                                                    <span className="text-xs text-gray-500">
                                                        {new Date(record.timestamp).toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                                                    <div>
                                                        <span className="font-medium">Fire:</span> {record.fire_count}
                                                    </div>
                                                    <div>
                                                        <span className="font-medium">Smoke:</span> {record.smoke_count}
                                                    </div>
                                                    <div>
                                                        <span className="font-medium">Confidence:</span> {(record.max_confidence * 100).toFixed(1)}%
                                                    </div>
                                                </div>
                                                {record.image_path && (
                                                    <div className="mt-2 flex items-center text-sm text-gray-500">
                                                        <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                                                        </svg>
                                                        Image saved
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Alert Sound (optional) */}
            {detectionResult && detectionResult.alert_level === 'high' && (
                <audio autoPlay>
                    <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmMcBSOJ2vTBeSIMFHnI9N2QQggWZrNq" type="audio/wav" />
                </audio>
            )}
        </div>
    );
};

export default FireSmokeDetectionApp;