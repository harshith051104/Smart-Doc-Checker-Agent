import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # Gemini Configuration
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
    
    # Flexprice Configuration
    FLEXPRICE_API_KEY = os.getenv("FLEXPRICE_API_KEY")
    FLEXPRICE_API_URL = os.getenv("FLEXPRICE_API_URL", "https://api.flexprice.io")
    PRICE_PER_DOCUMENT = 0.50  # $0.50 per document
    PRICE_PER_REPORT = 1.00    # $1.00 per report
    
    # Pathway Configuration
    PATHWAY_LICENSE_KEY = os.getenv("PATHWAY_LICENSE_KEY")
    
    # Redis Configuration
    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
    
    # App Configuration
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
    ALLOWED_EXTENSIONS = {'.pdf', '.docx', '.txt', '.doc'}