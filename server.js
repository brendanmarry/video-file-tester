const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const ffmpeg = require('fluent-ffmpeg');
const cron = require('node-cron');
const sharp = require('sharp');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// File upload configuration for videos
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    fs.ensureDirSync(uploadPath);
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 104857600 // 100MB
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/webm', 'video/quicktime'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only video files are allowed.'));
    }
  }
});

// Store processing jobs and results
const processingJobs = new Map();
const processingResults = new Map();

// EdgeVitals CLI configuration
const EDGEVITALS_CONFIG = {
  executable: process.env.EDGEVITALS_CLI_PATH || 'edgevitals',
  outputDir: process.env.OUTPUT_DIR || './outputs',
  frameRate: 30,
  analysisInterval: 1 // seconds
};

// Ensure output directory exists
fs.ensureDirSync(EDGEVITALS_CONFIG.outputDir);

// API Routes

// Upload video for processing
app.post('/api/upload', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    const jobId = uuidv4();
    const videoPath = req.file.path;
    const videoName = req.file.originalname;

    // Get video metadata
    const metadata = await getVideoMetadata(videoPath);
    
    // Create processing job
    const job = {
      id: jobId,
      videoPath: videoPath,
      videoName: videoName,
      status: 'uploaded',
      progress: 0,
      createdAt: new Date().toISOString(),
      metadata: metadata,
      results: null,
      error: null
    };

    processingJobs.set(jobId, job);

    // Start processing in background
    processVideo(jobId);

    res.json({
      success: true,
      jobId: jobId,
      message: 'Video uploaded successfully. Processing started.',
      metadata: metadata
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload video' });
  }
});

// Get processing status
app.get('/api/status/:jobId', (req, res) => {
  const jobId = req.params.jobId;
  const job = processingJobs.get(jobId);
  
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  res.json({
    jobId: jobId,
    status: job.status,
    progress: job.progress,
    results: job.results,
    error: job.error,
    metadata: job.metadata
  });
});

// Get all processing jobs
app.get('/api/jobs', (req, res) => {
  const jobs = Array.from(processingJobs.values()).map(job => ({
    id: job.id,
    videoName: job.videoName,
    status: job.status,
    progress: job.progress,
    createdAt: job.createdAt,
    metadata: job.metadata
  }));
  
  res.json(jobs);
});

// Get processing results
app.get('/api/results/:jobId', (req, res) => {
  const jobId = req.params.jobId;
  const job = processingJobs.get(jobId);
  
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  if (job.status !== 'completed') {
    return res.status(400).json({ error: 'Job not completed yet' });
  }

  res.json({
    jobId: jobId,
    results: job.results,
    metadata: job.metadata
  });
});

// Download processed video
app.get('/api/download/:jobId', (req, res) => {
  const jobId = req.params.jobId;
  const job = processingJobs.get(jobId);
  
  if (!job || job.status !== 'completed') {
    return res.status(404).json({ error: 'Processed video not found' });
  }

  const processedVideoPath = job.results.processedVideoPath;
  if (!fs.existsSync(processedVideoPath)) {
    return res.status(404).json({ error: 'Processed video file not found' });
  }

  res.download(processedVideoPath, `processed_${job.videoName}`);
});

// Delete job and files
app.delete('/api/jobs/:jobId', async (req, res) => {
  const jobId = req.params.jobId;
  const job = processingJobs.get(jobId);
  
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  try {
    // Delete files
    if (fs.existsSync(job.videoPath)) {
      await fs.remove(job.videoPath);
    }
    
    if (job.results && job.results.processedVideoPath && fs.existsSync(job.results.processedVideoPath)) {
      await fs.remove(job.results.processedVideoPath);
    }

    // Remove from memory
    processingJobs.delete(jobId);
    processingResults.delete(jobId);

    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

// Helper Functions

async function getVideoMetadata(videoPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) {
        reject(err);
        return;
      }

      const videoStream = metadata.streams.find(stream => stream.codec_type === 'video');
      if (!videoStream) {
        reject(new Error('No video stream found'));
        return;
      }

      resolve({
        duration: parseFloat(metadata.format.duration),
        width: videoStream.width,
        height: videoStream.height,
        fps: eval(videoStream.r_frame_rate),
        bitrate: parseInt(metadata.format.bit_rate),
        size: parseInt(metadata.format.size),
        codec: videoStream.codec_name
      });
    });
  });
}

async function processVideo(jobId) {
  const job = processingJobs.get(jobId);
  if (!job) return;

  try {
    job.status = 'processing';
    job.progress = 10;
    processingJobs.set(jobId, job);
    io.emit('job-update', { jobId, status: job.status, progress: job.progress });

    // Extract frames for EdgeVitals analysis
    const framesDir = path.join(EDGEVITALS_CONFIG.outputDir, jobId, 'frames');
    await fs.ensureDir(framesDir);
    
    job.progress = 20;
    processingJobs.set(jobId, job);
    io.emit('job-update', { jobId, status: job.status, progress: job.progress });

    // Extract frames using ffmpeg
    await extractFrames(job.videoPath, framesDir, job.metadata.fps);
    
    job.progress = 40;
    processingJobs.set(jobId, job);
    io.emit('job-update', { jobId, status: job.status, progress: job.progress });

    // Run EdgeVitals CLI analysis
    const edgevitalsResults = await runEdgeVitalsCLI(framesDir, jobId);
    
    job.progress = 70;
    processingJobs.set(jobId, job);
    io.emit('job-update', { jobId, status: job.status, progress: job.progress });

    // Generate processed video with vital signs overlay
    const processedVideoPath = await generateProcessedVideo(job.videoPath, edgevitalsResults, jobId);
    
    job.progress = 90;
    processingJobs.set(jobId, job);
    io.emit('job-update', { jobId, status: job.status, progress: job.progress });

    // Calculate summary statistics
    const summary = calculateSummary(edgevitalsResults, job.metadata.duration);

    // Store results
    job.results = {
      edgevitalsData: edgevitalsResults,
      summary: summary,
      processedVideoPath: processedVideoPath,
      framesDir: framesDir
    };
    
    job.status = 'completed';
    job.progress = 100;
    processingJobs.set(jobId, job);
    processingResults.set(jobId, job.results);

    io.emit('job-completed', { jobId, results: job.results });
    
    // Clean up frames directory
    await fs.remove(framesDir);

  } catch (error) {
    console.error('Processing error:', error);
    job.status = 'error';
    job.error = error.message;
    processingJobs.set(jobId, job);
    io.emit('job-error', { jobId, error: error.message });
  }
}

async function extractFrames(videoPath, framesDir, fps) {
  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .fps(fps)
      .output(path.join(framesDir, 'frame_%04d.png'))
      .on('end', () => {
        console.log('Frame extraction completed');
        resolve();
      })
      .on('error', (err) => {
        console.error('Frame extraction error:', err);
        reject(err);
      })
      .run();
  });
}

async function runEdgeVitalsCLI(framesDir, jobId) {
  // This is where you would integrate with your actual EdgeVitals CLI
  // For now, we'll create a mock implementation that simulates vital signs detection
  
  const frames = await fs.readdir(framesDir);
  const frameFiles = frames.filter(f => f.endsWith('.png')).sort();
  
  const results = {
    vitalSigns: [],
    heartRate: [],
    respiratoryRate: [],
    oxygenSaturation: [],
    bloodPressure: [],
    confidence: [],
    timestamps: [],
    faceDetected: [],
    quality: []
  };

  // Mock vital signs detection for demonstration
  // In reality, this would call your EdgeVitals CLI: edgevitals --input framesDir --output results.json
  for (let i = 0; i < frameFiles.length; i++) {
    const timestamp = i / 30; // Assuming 30 FPS
    const framePath = path.join(framesDir, frameFiles[i]);
    
    // Mock detection - in reality, this would be the output from edgevitals CLI
    const hasVitalSigns = Math.random() > 0.2; // 80% chance of detection
    const faceDetected = Math.random() > 0.1; // 90% chance of face detection
    const quality = Math.random() * 0.4 + 0.6; // Quality between 0.6-1.0
    
    const heartRate = hasVitalSigns && faceDetected ? 60 + Math.random() * 40 : null;
    const respiratoryRate = hasVitalSigns && faceDetected ? 12 + Math.random() * 8 : null;
    const oxygenSaturation = hasVitalSigns && faceDetected ? 95 + Math.random() * 5 : null;
    const bloodPressure = hasVitalSigns && faceDetected ? {
      systolic: 110 + Math.random() * 20,
      diastolic: 70 + Math.random() * 10
    } : null;
    const confidence = hasVitalSigns && faceDetected ? quality : 0;

    results.vitalSigns.push(hasVitalSigns);
    results.heartRate.push(heartRate);
    results.respiratoryRate.push(respiratoryRate);
    results.oxygenSaturation.push(oxygenSaturation);
    results.bloodPressure.push(bloodPressure);
    results.confidence.push(confidence);
    results.timestamps.push(timestamp);
    results.faceDetected.push(faceDetected);
    results.quality.push(quality);
  }

  return results;
}

async function generateProcessedVideo(originalVideoPath, edgevitalsResults, jobId) {
  const outputPath = path.join(EDGEVITALS_CONFIG.outputDir, jobId, 'processed_video.mp4');
  await fs.ensureDir(path.dirname(outputPath));

  return new Promise((resolve, reject) => {
    ffmpeg(originalVideoPath)
      .videoFilters([
        {
          filter: 'drawtext',
          options: {
            text: 'EdgeVitals Analysis - Heart Rate: %{metadata:heart_rate} | SpO2: %{metadata:oxygen_sat}',
            fontsize: 20,
            fontcolor: 'white',
            x: 10,
            y: 10,
            box: 1,
            boxcolor: 'black@0.7'
          }
        }
      ])
      .output(outputPath)
      .on('end', () => {
        console.log('Processed video generated');
        resolve(outputPath);
      })
      .on('error', (err) => {
        console.error('Video processing error:', err);
        reject(err);
      })
      .run();
  });
}

function calculateSummary(edgevitalsResults, videoDuration) {
  const totalFrames = edgevitalsResults.vitalSigns.length;
  const detectedFrames = edgevitalsResults.vitalSigns.filter(detected => detected).length;
  const detectionPercentage = (detectedFrames / totalFrames) * 100;

  const validHeartRates = edgevitalsResults.heartRate.filter(hr => hr !== null);
  const validRespiratoryRates = edgevitalsResults.respiratoryRate.filter(rr => rr !== null);
  const validOxygenSaturation = edgevitalsResults.oxygenSaturation.filter(spo2 => spo2 !== null);
  const validBloodPressure = edgevitalsResults.bloodPressure.filter(bp => bp !== null);

  const avgHeartRate = validHeartRates.length > 0 ? 
    validHeartRates.reduce((a, b) => a + b, 0) / validHeartRates.length : null;
  
  const avgRespiratoryRate = validRespiratoryRates.length > 0 ? 
    validRespiratoryRates.reduce((a, b) => a + b, 0) / validRespiratoryRates.length : null;
  
  const avgOxygenSaturation = validOxygenSaturation.length > 0 ? 
    validOxygenSaturation.reduce((a, b) => a + b, 0) / validOxygenSaturation.length : null;

  const avgBloodPressure = validBloodPressure.length > 0 ? {
    systolic: validBloodPressure.reduce((a, b) => a + b.systolic, 0) / validBloodPressure.length,
    diastolic: validBloodPressure.reduce((a, b) => a + b.diastolic, 0) / validBloodPressure.length
  } : null;

  const avgQuality = edgevitalsResults.quality.reduce((a, b) => a + b, 0) / edgevitalsResults.quality.length;

  return {
    videoDuration: videoDuration,
    totalFrames: totalFrames,
    detectedFrames: detectedFrames,
    detectionPercentage: Math.round(detectionPercentage * 100) / 100,
    averageHeartRate: avgHeartRate ? Math.round(avgHeartRate * 100) / 100 : null,
    averageRespiratoryRate: avgRespiratoryRate ? Math.round(avgRespiratoryRate * 100) / 100 : null,
    averageOxygenSaturation: avgOxygenSaturation ? Math.round(avgOxygenSaturation * 100) / 100 : null,
    averageBloodPressure: avgBloodPressure ? {
      systolic: Math.round(avgBloodPressure.systolic * 100) / 100,
      diastolic: Math.round(avgBloodPressure.diastolic * 100) / 100
    } : null,
    averageQuality: Math.round(avgQuality * 100) / 100,
    detectionQuality: detectionPercentage > 80 ? 'Excellent' : 
                     detectionPercentage > 60 ? 'Good' : 
                     detectionPercentage > 40 ? 'Fair' : 'Poor'
  };
}

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join-job', (data) => {
    const { jobId } = data;
    socket.join(jobId);
    console.log(`Client ${socket.id} joined job ${jobId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Cleanup old jobs every hour
cron.schedule('0 * * * *', async () => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  
  for (const [jobId, job] of processingJobs.entries()) {
    if (new Date(job.createdAt) < oneHourAgo && job.status === 'completed') {
      try {
        // Delete files
        if (fs.existsSync(job.videoPath)) {
          await fs.remove(job.videoPath);
        }
        if (job.results && job.results.processedVideoPath && fs.existsSync(job.results.processedVideoPath)) {
          await fs.remove(job.results.processedVideoPath);
        }
        
        // Remove from memory
        processingJobs.delete(jobId);
        processingResults.delete(jobId);
        
        console.log(`Cleaned up old job: ${jobId}`);
      } catch (error) {
        console.error(`Error cleaning up job ${jobId}:`, error);
      }
    }
  }
});

// Serve frontend files
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`🚀 Video File Tester with EdgeVitals running on port ${PORT}`);
  console.log(`📱 Frontend URL: http://localhost:${PORT}`);
  console.log(`📁 Upload directory: ${process.env.UPLOAD_PATH || './uploads'}`);
  console.log(`📁 Output directory: ${EDGEVITALS_CONFIG.outputDir}`);
});
