# 🎬 Video File Tester with EdgeVitals

A modern, responsive web application for testing video files and analyzing them for vital signs using the EdgeVitals CLI. Upload video files and get comprehensive vital signs analysis including heart rate, respiratory rate, oxygen saturation, and blood pressure detection.

## ✨ Features

- **Drag & Drop Upload**: Simply drag video files onto the upload area or click to browse
- **Multiple Format Support**: Supports MP4, AVI, MOV, WebM, and other video formats
- **EdgeVitals Integration**: Automatic vital signs analysis using EdgeVitals CLI
- **Real-time Processing**: Live progress updates during video analysis
- **Vital Signs Detection**: Heart rate, respiratory rate, oxygen saturation, and blood pressure
- **Video Preview**: Watch original and processed videos with vital signs overlay
- **Detailed Analytics**: Comprehensive analysis results with quality indicators
- **Export Results**: Download analysis results as JSON for further processing
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile devices
- **Modern UI**: Beautiful gradient design with smooth animations

## 🚀 Getting Started

### Prerequisites

- **Node.js** (version 14 or higher)
- **EdgeVitals CLI** installed and accessible in your PATH
- **FFmpeg** for video processing
- A modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/brendanmarry/video-file-tester.git
   ```

2. Navigate to the project directory:
   ```bash
   cd video-file-tester
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Install FFmpeg (if not already installed):
   ```bash
   # macOS
   brew install ffmpeg
   
   # Ubuntu/Debian
   sudo apt update && sudo apt install ffmpeg
   
   # Windows
   # Download from https://ffmpeg.org/download.html
   ```

5. Configure EdgeVitals CLI:
   - Copy `config.env.example` to `.env`
   - Update the `EDGEVITALS_CLI_PATH` to point to your EdgeVitals executable
   - Adjust other settings as needed

6. Start the server:
   ```bash
   npm start
   ```

7. Open your browser and go to `http://localhost:3001`

## 📖 How to Use

1. **Upload Videos**: 
   - Drag and drop video files onto the upload area, or
   - Click the upload area to browse and select files

2. **View Information**: 
   - Each uploaded video displays detailed information including:
     - File name and size
     - Video duration
     - Resolution (width x height)
     - File type
     - Last modified date

3. **Preview Videos**: 
   - Click the "Play" button to preview any video
   - Use the built-in video controls to play, pause, seek, etc.

4. **Manage Videos**: 
   - Remove individual videos with the "Remove" button
   - Clear all videos with the "Clear All" button

5. **Export Data**: 
   - Click "Download Info" to export all video information as a JSON file

## 🛠️ Technical Details

- **Frontend**: Pure HTML5, CSS3, and JavaScript (ES6+)
- **Video Processing**: Uses HTML5 Video API for metadata extraction
- **File Handling**: Client-side file processing with File API
- **Responsive Design**: CSS Grid and Flexbox for layout
- **No Dependencies**: No external libraries or frameworks required

## 📁 Project Structure

```
video-file-tester/
├── index.html          # Main HTML file
├── styles.css          # CSS styles and responsive design
├── script.js           # JavaScript functionality
└── README.md           # This file
```

## 🔧 Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 🙏 Acknowledgments

- Built with modern web technologies
- Inspired by the need for simple video file analysis tools
- Thanks to the HTML5 Video API for making this possible

## 📞 Support

If you encounter any issues or have questions, please:
1. Check the browser console for error messages
2. Ensure you're using a supported browser
3. Try refreshing the page
4. Open an issue on GitHub

---

Made with ❤️ for the developer community
