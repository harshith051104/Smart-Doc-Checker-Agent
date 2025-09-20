from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import List, Dict
from pydantic import BaseModel
import uuid
import os
import shutil
from datetime import datetime
import redis
import json

from config import Config
from utils.document_processor import DocumentProcessor
from services.ai_analyzer import AIAnalyzer
from services.flexprice_service import FlexpriceService
from services.pathway_monitor import PathwayMonitor

# Pydantic models
class GenerateReportRequest(BaseModel):
    analysis_id: str
    user_id: str = "default_user"

app = FastAPI(title="Smart Doc Checker Agent")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
document_processor = DocumentProcessor()
ai_analyzer = AIAnalyzer()
flexprice_service = FlexpriceService()
redis_client = redis.Redis.from_url(Config.REDIS_URL, decode_responses=True)

# Global variables
pathway_monitor = None
external_updates = []

# Create upload directory
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.post("/api/upload")
async def upload_documents(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    user_id: str = "default_user"
):
    """Upload and analyze multiple documents"""
    
    if len(files) > 3:
        raise HTTPException(status_code=400, detail="Maximum 3 documents allowed")
    
    analysis_id = str(uuid.uuid4())
    uploaded_docs = []
    
    try:
        # Process each uploaded file
        for file in files:
            # Validate file
            file_ext = os.path.splitext(file.filename)[1].lower()
            if file_ext not in Config.ALLOWED_EXTENSIONS:
                raise HTTPException(
                    status_code=400, 
                    detail=f"File type {file_ext} not allowed"
                )
            
            # Save file
            file_path = os.path.join(UPLOAD_DIR, f"{analysis_id}_{file.filename}")
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Extract text and key statements
            text = document_processor.extract_text(file_path, file_ext)
            statements = document_processor.extract_key_statements(text)
            
            uploaded_docs.append({
                "name": file.filename,
                "path": file_path,
                "content": text[:5000],  # Limit for storage
                "statements": statements,
                "upload_time": datetime.now().isoformat()
            })
            
            # Bill for document analysis
            billing_result = await flexprice_service.bill_document_analysis(
                file.filename, 
                user_id
            )
        
        # Store in Redis for processing
        redis_client.setex(
            f"analysis:{analysis_id}",
            3600,  # Expire after 1 hour
            json.dumps(uploaded_docs)
        )
        
        # Update usage counter
        await update_usage_counter(user_id, "documents", len(files))
        
        # Start background analysis
        background_tasks.add_task(analyze_documents, analysis_id, user_id)
        
        return {
            "analysis_id": analysis_id,
            "documents_uploaded": len(files),
            "status": "processing",
            "message": "Documents uploaded successfully. Analysis in progress."
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def analyze_documents(analysis_id: str, user_id: str):
    """Background task to analyze documents"""
    try:
        # Retrieve documents from Redis
        docs_json = redis_client.get(f"analysis:{analysis_id}")
        if not docs_json:
            return
        
        documents = json.loads(docs_json)
        
        # Perform AI analysis
        conflicts = await ai_analyzer.find_contradictions(documents)
        
        # Store results
        redis_client.setex(
            f"results:{analysis_id}",
            3600,
            json.dumps(conflicts)
        )
        
    except Exception as e:
        print(f"Analysis error: {e}")

@app.get("/api/analysis/{analysis_id}")
async def get_analysis_results(analysis_id: str):
    """Get analysis results"""
    results = redis_client.get(f"results:{analysis_id}")
    
    if not results:
        return {
            "status": "processing",
            "message": "Analysis still in progress. Please check back in a moment."
        }
    
    return {
        "status": "completed",
        "results": json.loads(results),
        "analysis_id": analysis_id
    }

@app.post("/api/generate-report")
async def generate_report(request: GenerateReportRequest):
    """Generate a detailed conflict report"""
    
    # Get analysis results
    results = redis_client.get(f"results:{request.analysis_id}")
    if not results:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    conflicts = json.loads(results)
    
    # Generate report
    report = {
        "report_id": str(uuid.uuid4()),
        "analysis_id": request.analysis_id,
        "generated_at": datetime.now().isoformat(),
        "summary": {
            "total_conflicts": len(conflicts.get("conflicts", [])),
            "high_severity": sum(1 for c in conflicts.get("conflicts", []) 
                               if c.get("severity") == "High"),
            "medium_severity": sum(1 for c in conflicts.get("conflicts", []) 
                                 if c.get("severity") == "Medium"),
            "low_severity": sum(1 for c in conflicts.get("conflicts", []) 
                              if c.get("severity") == "Low")
        },
        "conflicts": conflicts.get("conflicts", []),
        "recommendations": generate_recommendations(conflicts)
    }
    
    # Bill for report generation
    await flexprice_service.bill_report_generation(report["report_id"], request.user_id)
    
    # Update usage counter
    await update_usage_counter(request.user_id, "reports", 1)
    
    # Store report
    redis_client.setex(
        f"report:{report['report_id']}",
        86400,  # Expire after 24 hours
        json.dumps(report)
    )
    
    return report

def generate_recommendations(conflicts: Dict) -> List[str]:
    """Generate recommendations based on conflicts"""
    recommendations = []
    
    conflict_types = set()
    for conflict in conflicts.get("conflicts", []):
        conflict_types.add(conflict.get("type"))
    
    if "deadline" in str(conflict_types):
        recommendations.append("Standardize all deadline specifications across documents")
    
    if "attendance" in str(conflict_types):
        recommendations.append("Create a single source of truth for attendance policies")
    
    if "notice_period" in str(conflict_types):
        recommendations.append("Align notice period requirements in all contracts")
    
    recommendations.append("Schedule regular document review sessions")
    recommendations.append("Implement version control for policy documents")
    
    return recommendations

@app.get("/api/usage/{user_id}")
async def get_usage_stats(user_id: str):
    """Get usage statistics"""
    stats = await flexprice_service.get_usage_stats(user_id)
    
    # Add local counters
    local_stats = {
        "documents_analyzed": int(redis_client.get(f"usage:{user_id}:documents") or 0),
        "reports_generated": int(redis_client.get(f"usage:{user_id}:reports") or 0),
        "external_updates": len(external_updates)
    }
    
    return {**stats, **local_stats}

async def update_usage_counter(user_id: str, counter_type: str, increment: int = 1):
    """Update usage counters"""
    key = f"usage:{user_id}:{counter_type}"
    current = int(redis_client.get(key) or 0)
    redis_client.set(key, current + increment)

@app.post("/api/monitor/start")
async def start_external_monitoring(source_url: str = "https://college.edu/rules"):
    """Start monitoring external document source"""
    global pathway_monitor
    
    if pathway_monitor and pathway_monitor.monitoring_active:
        return {"status": "already_monitoring"}
    
    async def handle_update(update: Dict):
        """Handle external document updates"""
        external_updates.append(update)
        
        # Trigger re-analysis if needed
        print(f"External update detected: {update}")
        
        # Store update in Redis
        redis_client.lpush("external_updates", json.dumps(update))
        redis_client.ltrim("external_updates", 0, 99)  # Keep last 100 updates
    
    pathway_monitor = PathwayMonitor(handle_update)
    
    # Start monitoring in background
    import asyncio
    asyncio.create_task(pathway_monitor.start_monitoring(source_url))
    
    return {
        "status": "monitoring_started",
        "source": source_url,
        "message": "External document monitoring activated"
    }

@app.get("/api/monitor/updates")
async def get_external_updates():
    """Get recent external updates"""
    updates = redis_client.lrange("external_updates", 0, 9)
    return {
        "updates": [json.loads(u) for u in updates],
        "total": redis_client.llen("external_updates")
    }

@app.post("/api/monitor/stop")
async def stop_external_monitoring():
    """Stop external monitoring"""
    global pathway_monitor
    
    if pathway_monitor:
        pathway_monitor.stop_monitoring()
        return {"status": "monitoring_stopped"}
    
    return {"status": "not_monitoring"}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "redis": redis_client.ping(),
            "ai_analyzer": bool(Config.OPENAI_API_KEY),
            "flexprice": bool(Config.FLEXPRICE_API_KEY)
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)