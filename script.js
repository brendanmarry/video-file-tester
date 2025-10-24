class VideoFileTesterWithEdgeVitals {
    constructor() {
        this.videos = [];
        this.processingJobs = new Map();
        this.socket = null;
        this.initializeElements();
        this.bindEvents();
        this.initializeSocket();
        this.loadExistingJobs();
    }

    initializeElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.videoList = document.getElementById('videoList');
        this.processingJobsContainer = document.getElementById('processingJobs');
        this.clearAllBtn = document.getElementById('clearAll');
        this.downloadInfoBtn = document.getElementById('downloadInfo');
    }

    bindEvents() {
        // Upload area events
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));

        // File input change
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // Control buttons
        this.clearAllBtn.addEventListener('click', () => this.clearAll());
        this.downloadInfoBtn.addEventListener('click', () => this.downloadResults());
    }

    initializeSocket() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Connected to server');
        });

        this.socket.on('job-update', (data) => {
            this.updateJobProgress(data.jobId, data.status, data.progress);
        });

        this.socket.on('job-completed', (data) => {
            this.handleJobCompleted(data.jobId, data.results);
        });

        this.socket.on('job-error', (data) => {
            this.handleJobError(data.jobId, data.error);
        });
    }

    async loadExistingJobs() {
        try {
            const response = await fetch('/api/jobs');
            const jobs = await response.json();
            
            jobs.forEach(job => {
                this.processingJobs.set(job.id, job);
            });
            
            this.renderProcessingJobs();
        } catch (error) {
            console.error('Error loading existing jobs:', error);
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('video/'));
        this.processFiles(files);
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        this.processFiles(files);
    }

    async processFiles(files) {
        for (const file of files) {
            if (file.type.startsWith('video/')) {
                await this.uploadVideo(file);
            }
        }
    }

    async uploadVideo(file) {
        const formData = new FormData();
        formData.append('video', file);

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                // Add to processing jobs
                const job = {
                    id: result.jobId,
                    videoName: file.name,
                    status: 'uploaded',
                    progress: 0,
                    createdAt: new Date().toISOString(),
                    metadata: result.metadata,
                    results: null,
                    error: null
                };
                
                this.processingJobs.set(result.jobId, job);
                this.socket.emit('join-job', { jobId: result.jobId });
                this.renderProcessingJobs();
            } else {
                alert('Upload failed: ' + result.error);
            }
        } catch (error) {
            console.error('Upload error:', error);
            alert('Upload failed: ' + error.message);
        }
    }

    updateJobProgress(jobId, status, progress) {
        const job = this.processingJobs.get(jobId);
        if (job) {
            job.status = status;
            job.progress = progress;
            this.processingJobs.set(jobId, job);
            this.renderProcessingJobs();
        }
    }

    handleJobCompleted(jobId, results) {
        const job = this.processingJobs.get(jobId);
        if (job) {
            job.status = 'completed';
            job.progress = 100;
            job.results = results;
            this.processingJobs.set(jobId, job);
            this.renderProcessingJobs();
            this.renderVideoList();
        }
    }

    handleJobError(jobId, error) {
        const job = this.processingJobs.get(jobId);
        if (job) {
            job.status = 'error';
            job.error = error;
            this.processingJobs.set(jobId, job);
            this.renderProcessingJobs();
        }
    }

    renderProcessingJobs() {
        this.processingJobsContainer.innerHTML = '';
        
        if (this.processingJobs.size === 0) {
            this.processingJobsContainer.innerHTML = '<p style="text-align: center; color: white; margin: 20px 0;">No processing jobs</p>';
            return;
        }

        for (const [jobId, job] of this.processingJobs.entries()) {
            const jobElement = this.createJobElement(job);
            this.processingJobsContainer.appendChild(jobElement);
        }
    }

    createJobElement(job) {
        const jobDiv = document.createElement('div');
        jobDiv.className = `processing-job ${job.status}`;
        jobDiv.id = `job-${job.id}`;

        const statusClass = job.status === 'completed' ? 'completed' : 
                           job.status === 'error' ? 'error' : 'processing';

        let vitalSignsResults = '';
        if (job.results && job.results.summary) {
            const summary = job.results.summary;
            vitalSignsResults = `
                <div class="vital-signs-results">
                    <h4>Vital Signs Analysis Results</h4>
                    <div class="vital-signs-grid">
                        ${summary.averageHeartRate ? `
                            <div class="vital-sign-item">
                                <div class="vital-sign-value">${summary.averageHeartRate}</div>
                                <div class="vital-sign-label">Heart Rate (BPM)</div>
                            </div>
                        ` : ''}
                        ${summary.averageRespiratoryRate ? `
                            <div class="vital-sign-item">
                                <div class="vital-sign-value">${summary.averageRespiratoryRate}</div>
                                <div class="vital-sign-label">Respiratory Rate</div>
                            </div>
                        ` : ''}
                        ${summary.averageOxygenSaturation ? `
                            <div class="vital-sign-item">
                                <div class="vital-sign-value">${summary.averageOxygenSaturation}%</div>
                                <div class="vital-sign-label">Oxygen Saturation</div>
                            </div>
                        ` : ''}
                        ${summary.averageBloodPressure ? `
                            <div class="vital-sign-item">
                                <div class="vital-sign-value">${summary.averageBloodPressure.systolic}/${summary.averageBloodPressure.diastolic}</div>
                                <div class="vital-sign-label">Blood Pressure</div>
                            </div>
                        ` : ''}
                        <div class="vital-sign-item">
                            <div class="vital-sign-value">${summary.detectionPercentage}%</div>
                            <div class="vital-sign-label">Detection Rate</div>
                        </div>
                        <div class="vital-sign-item">
                            <div class="vital-sign-value quality-indicator quality-${summary.detectionQuality.toLowerCase()}">${summary.detectionQuality}</div>
                            <div class="vital-sign-label">Quality</div>
                        </div>
                    </div>
                </div>
            `;
        }

        jobDiv.innerHTML = `
            <div class="job-header">
                <div class="job-title">${job.videoName}</div>
                <div class="job-status ${statusClass}">${job.status}</div>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${job.progress}%"></div>
            </div>
            <div class="job-details">
                <div><strong>Duration:</strong> ${this.formatDuration(job.metadata.duration)}</div>
                <div><strong>Resolution:</strong> ${job.metadata.width}x${job.metadata.height}</div>
                <div><strong>FPS:</strong> ${Math.round(job.metadata.fps)}</div>
                <div><strong>Size:</strong> ${this.formatFileSize(job.metadata.size)}</div>
                <div><strong>Started:</strong> ${new Date(job.createdAt).toLocaleString()}</div>
                ${job.error ? `<div style="color: #e74c3c;"><strong>Error:</strong> ${job.error}</div>` : ''}
            </div>
            ${vitalSignsResults}
            <div class="video-actions" style="margin-top: 15px;">
                ${job.status === 'completed' ? `
                    <button class="btn btn-primary btn-small" onclick="videoTester.downloadProcessedVideo('${job.id}')">Download Processed Video</button>
                ` : ''}
                <button class="btn btn-secondary btn-small" onclick="videoTester.removeJob('${job.id}')">Remove</button>
            </div>
        `;

        return jobDiv;
    }

    renderVideoList() {
        this.videoList.innerHTML = '';
        
        const completedJobs = Array.from(this.processingJobs.values()).filter(job => job.status === 'completed');
        
        if (completedJobs.length === 0) {
            this.videoList.innerHTML = '<p style="text-align: center; color: white; grid-column: 1 / -1;">No completed analyses yet</p>';
            return;
        }

        completedJobs.forEach(job => {
            const videoItem = this.createVideoItem(job);
            this.videoList.appendChild(videoItem);
        });
    }

    createVideoItem(job) {
        const item = document.createElement('div');
        item.className = 'video-item';
        
        const duration = this.formatDuration(job.metadata.duration);
        const size = this.formatFileSize(job.metadata.size);
        const dimensions = `${job.metadata.width}x${job.metadata.height}`;
        const summary = job.results ? job.results.summary : null;
        
        let vitalSignsInfo = '';
        if (summary) {
            vitalSignsInfo = `
                <div style="margin-top: 10px; padding: 10px; background: #f8f9fa; border-radius: 8px;">
                    <strong>Vital Signs Summary:</strong><br>
                    ${summary.averageHeartRate ? `Heart Rate: ${summary.averageHeartRate} BPM<br>` : ''}
                    ${summary.averageRespiratoryRate ? `Respiratory Rate: ${summary.averageRespiratoryRate}<br>` : ''}
                    ${summary.averageOxygenSaturation ? `SpO2: ${summary.averageOxygenSaturation}%<br>` : ''}
                    Detection Rate: ${summary.detectionPercentage}%<br>
                    Quality: <span class="quality-indicator quality-${summary.detectionQuality.toLowerCase()}">${summary.detectionQuality}</span>
                </div>
            `;
        }
        
        item.innerHTML = `
            <div class="video-preview">
                <video controls width="100%" height="200">
                    <source src="/api/download/${job.id}" type="video/mp4">
                    Your browser does not support the video tag.
                </video>
            </div>
            <div class="video-info">
                <h3>${job.videoName}</h3>
                <div class="video-details">
                    <div><strong>Size:</strong> ${size}</div>
                    <div><strong>Duration:</strong> ${duration}</div>
                    <div><strong>Resolution:</strong> ${dimensions}</div>
                    <div><strong>FPS:</strong> ${Math.round(job.metadata.fps)}</div>
                    <div><strong>Analyzed:</strong> ${new Date(job.createdAt).toLocaleDateString()}</div>
                </div>
                ${vitalSignsInfo}
                <div class="video-actions">
                    <button class="btn btn-primary btn-small" onclick="videoTester.downloadProcessedVideo('${job.id}')">Download</button>
                    <button class="btn btn-secondary btn-small" onclick="videoTester.removeJob('${job.id}')">Remove</button>
                </div>
            </div>
        `;
        
        return item;
    }

    async downloadProcessedVideo(jobId) {
        try {
            const response = await fetch(`/api/download/${jobId}`);
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `processed_${this.processingJobs.get(jobId).videoName}`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                alert('Download failed: ' + response.statusText);
            }
        } catch (error) {
            console.error('Download error:', error);
            alert('Download failed: ' + error.message);
        }
    }

    async removeJob(jobId) {
        if (confirm('Are you sure you want to remove this job and all its files?')) {
            try {
                const response = await fetch(`/api/jobs/${jobId}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    this.processingJobs.delete(jobId);
                    this.renderProcessingJobs();
                    this.renderVideoList();
                } else {
                    alert('Failed to remove job');
                }
            } catch (error) {
                console.error('Remove error:', error);
                alert('Failed to remove job: ' + error.message);
            }
        }
    }

    clearAll() {
        if (confirm('Are you sure you want to clear all jobs and files?')) {
            // Remove all jobs from server
            for (const jobId of this.processingJobs.keys()) {
                this.removeJob(jobId);
            }
        }
    }

    async downloadResults() {
        const completedJobs = Array.from(this.processingJobs.values()).filter(job => job.status === 'completed');
        
        if (completedJobs.length === 0) {
            alert('No completed analyses to download');
            return;
        }

        const results = completedJobs.map(job => ({
            videoName: job.videoName,
            metadata: job.metadata,
            results: job.results,
            createdAt: job.createdAt
        }));

        const dataStr = JSON.stringify(results, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `edgevitals-results-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
    }

    formatDuration(seconds) {
        if (!seconds || isNaN(seconds)) return 'Unknown';
        
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        
        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        } else {
            return `${minutes}:${secs.toString().padStart(2, '0')}`;
        }
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// Initialize the application
const videoTester = new VideoFileTesterWithEdgeVitals();