# 🎬 Video File Tester

A modern, responsive web application for testing and analyzing video files. Upload multiple video files and get detailed information about their properties including duration, resolution, file size, and more.

## ✨ Features

- **Drag & Drop Upload**: Simply drag video files onto the upload area or click to browse
- **Multiple Format Support**: Supports MP4, AVI, MOV, WebM, and other video formats
- **Video Preview**: Watch your videos directly in the browser
- **Detailed Information**: View file size, duration, resolution, type, and modification date
- **Export Data**: Download video information as JSON for further analysis
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile devices
- **Modern UI**: Beautiful gradient design with smooth animations

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- No additional software installation required

### Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/video-file-tester.git
   ```

2. Navigate to the project directory:
   ```bash
   cd video-file-tester
   ```

3. Open `index.html` in your web browser:
   - Double-click the file, or
   - Right-click and select "Open with" → your preferred browser, or
   - Use a local server for better performance

### Using a Local Server (Recommended)

For the best experience, serve the files using a local server:

**Using Python:**
```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

**Using Node.js:**
```bash
npx http-server
```

**Using PHP:**
```bash
php -S localhost:8000
```

Then open `http://localhost:8000` in your browser.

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
