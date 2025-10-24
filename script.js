class VideoFileTester {
    constructor() {
        this.videos = [];
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.videoList = document.getElementById('videoList');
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
        this.downloadInfoBtn.addEventListener('click', () => this.downloadInfo());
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
                await this.addVideo(file);
            }
        }
    }

    async addVideo(file) {
        const videoData = {
            id: Date.now() + Math.random(),
            file: file,
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified,
            duration: 0,
            dimensions: { width: 0, height: 0 },
            url: URL.createObjectURL(file)
        };

        // Get video metadata
        try {
            const metadata = await this.getVideoMetadata(videoData.url);
            videoData.duration = metadata.duration;
            videoData.dimensions = metadata.dimensions;
        } catch (error) {
            console.error('Error getting video metadata:', error);
        }

        this.videos.push(videoData);
        this.renderVideoList();
    }

    getVideoMetadata(url) {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.preload = 'metadata';
            
            video.onloadedmetadata = () => {
                resolve({
                    duration: video.duration,
                    dimensions: {
                        width: video.videoWidth,
                        height: video.videoHeight
                    }
                });
                URL.revokeObjectURL(url);
            };
            
            video.onerror = () => {
                reject(new Error('Failed to load video metadata'));
                URL.revokeObjectURL(url);
            };
            
            video.src = url;
        });
    }

    renderVideoList() {
        this.videoList.innerHTML = '';
        
        if (this.videos.length === 0) {
            this.videoList.innerHTML = '<p style="text-align: center; color: white; grid-column: 1 / -1;">No videos uploaded yet</p>';
            return;
        }

        this.videos.forEach(video => {
            const videoItem = this.createVideoItem(video);
            this.videoList.appendChild(videoItem);
        });
    }

    createVideoItem(video) {
        const item = document.createElement('div');
        item.className = 'video-item';
        
        const duration = this.formatDuration(video.duration);
        const size = this.formatFileSize(video.size);
        const dimensions = `${video.dimensions.width}x${video.dimensions.height}`;
        
        item.innerHTML = `
            <div class="video-preview">
                <video controls width="100%" height="200">
                    <source src="${video.url}" type="${video.type}">
                    Your browser does not support the video tag.
                </video>
            </div>
            <div class="video-info">
                <h3>${video.name}</h3>
                <div class="video-details">
                    <div><strong>Size:</strong> ${size}</div>
                    <div><strong>Duration:</strong> ${duration}</div>
                    <div><strong>Resolution:</strong> ${dimensions}</div>
                    <div><strong>Type:</strong> ${video.type}</div>
                    <div><strong>Modified:</strong> ${new Date(video.lastModified).toLocaleDateString()}</div>
                </div>
                <div class="video-actions">
                    <button class="btn btn-primary btn-small" onclick="videoTester.playVideo('${video.id}')">Play</button>
                    <button class="btn btn-secondary btn-small" onclick="videoTester.removeVideo('${video.id}')">Remove</button>
                </div>
            </div>
        `;
        
        return item;
    }

    playVideo(id) {
        const video = this.videos.find(v => v.id == id);
        if (video) {
            const videoElement = document.querySelector(`video[src="${video.url}"]`);
            if (videoElement) {
                videoElement.play();
            }
        }
    }

    removeVideo(id) {
        this.videos = this.videos.filter(v => {
            if (v.id == id) {
                URL.revokeObjectURL(v.url);
                return false;
            }
            return true;
        });
        this.renderVideoList();
    }

    clearAll() {
        if (confirm('Are you sure you want to clear all videos?')) {
            this.videos.forEach(video => URL.revokeObjectURL(video.url));
            this.videos = [];
            this.renderVideoList();
        }
    }

    downloadInfo() {
        if (this.videos.length === 0) {
            alert('No videos to export info for');
            return;
        }

        const info = this.videos.map(video => ({
            name: video.name,
            size: video.size,
            type: video.type,
            duration: video.duration,
            dimensions: video.dimensions,
            lastModified: new Date(video.lastModified).toISOString()
        }));

        const dataStr = JSON.stringify(info, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `video-info-${new Date().toISOString().split('T')[0]}.json`;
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
const videoTester = new VideoFileTester();
