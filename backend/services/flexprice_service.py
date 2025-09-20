import httpx
from typing import Dict
from config import Config
import json

class FlexpriceService:
    def __init__(self):
        self.api_key = Config.FLEXPRICE_API_KEY
        self.api_url = Config.FLEXPRICE_API_URL
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
    
    async def bill_document_analysis(self, document_name: str, user_id: str) -> Dict:
        """Bill for document analysis"""
        billing_data = {
            "user_id": user_id,
            "service": "document_analysis",
            "item": document_name,
            "amount": Config.PRICE_PER_DOCUMENT,
            "currency": "USD"
        }
        
        return await self._send_billing_request(billing_data)
    
    async def bill_report_generation(self, report_id: str, user_id: str) -> Dict:
        """Bill for report generation"""
        billing_data = {
            "user_id": user_id,
            "service": "report_generation",
            "item": f"Report_{report_id}",
            "amount": Config.PRICE_PER_REPORT,
            "currency": "USD"
        }
        
        return await self._send_billing_request(billing_data)
    
    async def _send_billing_request(self, data: Dict) -> Dict:
        """Send billing request to Flexprice"""
        try:
            # For demo purposes, simulate API call
            if not Config.FLEXPRICE_API_KEY:
                # Mock response when API key not configured
                return {
                    "success": True,
                    "transaction_id": f"mock_{data['service']}_{data['user_id']}",
                    "amount": data['amount'],
                    "status": "completed"
                }
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_url}/billing/charge",
                    headers=self.headers,
                    json=data
                )
                
                if response.status_code == 200:
                    return response.json()
                else:
                    return {
                        "success": False,
                        "error": f"Billing failed: {response.status_code}"
                    }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    async def get_usage_stats(self, user_id: str) -> Dict:
        """Get usage statistics for a user"""
        try:
            if not Config.FLEXPRICE_API_KEY:
                # Mock usage stats
                return {
                    "documents_analyzed": 5,
                    "reports_generated": 3,
                    "total_cost": 5.50,
                    "current_month_cost": 2.50
                }
            
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.api_url}/usage/{user_id}",
                    headers=self.headers
                )
                
                if response.status_code == 200:
                    return response.json()
                else:
                    return {"error": "Failed to fetch usage stats"}
        except Exception as e:
            return {"error": str(e)}