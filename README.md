# BigQuery Release Notes Viewer

A Flask web application that fetches, parses, and displays Google Cloud BigQuery release notes from the official Atom feed.

## Features
- Fetches real-time BigQuery release notes feed.
- Clean and modern web interface.
- REST API endpoint to retrieve parsed release notes in JSON format.

## Getting Started

### Prerequisites
- Python 3.x
- Flask

### Installation

1. Create and activate a virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run the application:
   ```bash
   python3 app.py
   ```
