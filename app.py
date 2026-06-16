import os
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify

app = Flask(__name__)

# Atom Namespace mapping
NAMESPACES = {'atom': 'http://www.w3.org/2005/Atom'}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
    )
    
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
            
        root = ET.fromstring(xml_data)
        entries = []
        
        for entry in root.findall('atom:entry', NAMESPACES):
            # Parse title
            title_el = entry.find('atom:title', NAMESPACES)
            title = title_el.text if title_el is not None else "BigQuery Update"
            
            # Parse link
            link = ""
            link_el = entry.find('atom:link', NAMESPACES)
            if link_el is not None:
                link = link_el.attrib.get('href', '')
            
            # Parse updated/published date
            updated_el = entry.find('atom:updated', NAMESPACES)
            published_el = entry.find('atom:published', NAMESPACES)
            
            date_str = ""
            if updated_el is not None and updated_el.text:
                date_str = updated_el.text
            elif published_el is not None and published_el.text:
                date_str = published_el.text
                
            # Parse content (usually html type in release notes feed)
            content_el = entry.find('atom:content', NAMESPACES)
            content = ""
            if content_el is not None:
                content = content_el.text or ""
            else:
                summary_el = entry.find('atom:summary', NAMESPACES)
                if summary_el is not None:
                    content = summary_el.text or ""
                    
            # Parse ID/tag for unique identifier
            id_el = entry.find('atom:id', NAMESPACES)
            entry_id = id_el.text if id_el is not None else ""
            
            entries.append({
                'id': entry_id,
                'title': title,
                'link': link,
                'date': date_str,
                'content': content
            })
            
        return jsonify({
            'status': 'success',
            'count': len(entries),
            'notes': entries
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=True)
