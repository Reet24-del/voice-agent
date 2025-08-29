#!/usr/bin/env python3
"""
Simple HTTP server for ARIA Voice Assistant
Serves the modern redesigned interface
"""

import http.server
import socketserver
import json
import os
from urllib.parse import urlparse, parse_qs
import datetime

class ARIAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="public", **kwargs)
    
    def do_GET(self):
        parsed_path = urlparse(self.path)
        
        if parsed_path.path == '/health':
            self.send_health_check()
        elif parsed_path.path == '/api/test':
            self.send_api_test()
        elif parsed_path.path.startswith('/api/'):
            self.send_api_placeholder()
        else:
            super().do_GET()
    
    def do_POST(self):
        # Handle POST requests to API endpoints
        parsed_path = urlparse(self.path)
        if parsed_path.path.startswith('/api/'):
            self.send_api_placeholder()
        else:
            self.send_error(404, "Not Found")
    
    def send_health_check(self):
        response = {
            "status": "healthy",
            "timestamp": datetime.datetime.now().isoformat(),
            "message": "ARIA Python server is running",
            "services": {
                "frontend": "✅ Active",
                "backend": "⚠️ Limited (demo mode)"
            }
        }
        self.send_json_response(response)
    
    def send_api_test(self):
        response = {
            "success": True,
            "message": "Backend connection successful (Python server)",
            "timestamp": datetime.datetime.now().isoformat(),
            "note": "This is a demo server for the modern ARIA interface"
        }
        self.send_json_response(response)
    
    def send_api_placeholder(self):
        response = {
            "success": False,
            "error": "API endpoint not implemented in demo mode",
            "message": "This is a demo server showing the modern ARIA interface",
            "timestamp": datetime.datetime.now().isoformat()
        }
        self.send_json_response(response, status=501)
    
    def send_json_response(self, data, status=200):
        self.send_response(status)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(data, indent=2).encode())
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

def run_server(port=8080):
    try:
        with socketserver.TCPServer(("", port), ARIAHandler) as httpd:
            print("=" * 50)
            print("    ARIA - Advanced Voice Assistant")
            print("=" * 50)
            print()
            print(f"🚀 Server started successfully!")
            print(f"🌐 Access ARIA at: http://localhost:{port}")
            print(f"📋 Health check: http://localhost:{port}/health")
            print(f"🔧 API test: http://localhost:{port}/api/test")
            print()
            print("✨ Features available:")
            print("  ✅ Modern redesigned interface")
            print("  ✅ Responsive design")
            print("  ✅ Beautiful UI components")
            print("  ⚠️  Backend APIs (demo mode)")
            print()
            print("Press Ctrl+C to stop the server")
            print("-" * 50)
            
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print("\n🛑 Shutting down server...")
        print("Server stopped.")
    except OSError as e:
        if e.errno == 10048:  # Port already in use
            print(f"❌ Port {port} is already in use.")
            print(f"🔄 Trying port {port + 1}...")
            run_server(port + 1)
        else:
            print(f"❌ Error starting server: {e}")

if __name__ == "__main__":
    # Change to the script's directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    run_server(8080)
