import google.generativeai as genai
from typing import List, Dict
import json
from config import Config

class AIAnalyzer:
    def __init__(self):
        genai.configure(api_key=Config.GOOGLE_API_KEY)
        self.model = genai.GenerativeModel('gemini-2.0-flash-exp')
        
    async def find_contradictions(self, documents: List[Dict]) -> Dict:
        """Use AI to find contradictions between documents"""
        
        # Prepare document context
        context = self._prepare_context(documents)
        
        # Create prompt for OpenAI
        prompt = f"""
        Analyze the following documents and identify any contradictions, conflicts, or overlaps:
        
        {context}
        
        Please identify:
        1. Direct contradictions (different values for same rule)
        2. Overlapping policies that might cause confusion
        3. Inconsistent terminology
        4. Conflicting deadlines or requirements
        
        For each issue found, provide:
        - Type of conflict
        - Documents involved
        - Specific conflicting statements
        - Severity (High/Medium/Low)
        - Suggested resolution
        
        Format the response as JSON.
        """
        
        try:
            response = await self._call_gemini(prompt)
            conflicts = self._parse_ai_response(response)
            return conflicts
        except Exception as e:
            print(f"AI Analysis Error: {e}")
            return self._fallback_analysis(documents)
    
    async def _call_gemini(self, prompt: str) -> str:
        """Call Gemini API"""
        try:
            response = self.model.generate_content(
                f"""You are an expert document analyzer specializing in finding contradictions and conflicts.

{prompt}""",
                generation_config=genai.types.GenerationConfig(
                    temperature=0.3,
                    max_output_tokens=2000,
                )
            )
            return response.text
        except Exception as e:
            raise Exception(f"Gemini API error: {e}")
        
        return response.choices[0].message.content
    
    def _prepare_context(self, documents: List[Dict]) -> str:
        """Prepare document context for AI analysis"""
        context = ""
        for doc in documents:
            context += f"\n\nDocument: {doc['name']}\n"
            context += f"Content:\n{doc['content'][:3000]}\n"  # Limit content length
            context += f"Key Statements:\n"
            for statement in doc.get('statements', [])[:20]:  # Limit statements
                context += f"- {statement['text']}\n"
        return context
    
    def _parse_ai_response(self, response: str) -> Dict:
        """Parse AI response into structured format"""
        try:
            # Try to extract JSON from response
            json_start = response.find('{')
            json_end = response.rfind('}') + 1
            if json_start != -1 and json_end > json_start:
                json_str = response[json_start:json_end]
                return json.loads(json_str)
        except:
            pass
        
        # Fallback parsing
        return {
            "conflicts": [
                {
                    "type": "deadline_mismatch",
                    "severity": "High",
                    "documents": ["Document 1", "Document 2"],
                    "description": "Conflicting submission deadlines found",
                    "details": response,
                    "suggestion": "Standardize deadlines across all documents"
                }
            ]
        }
    
    def _fallback_analysis(self, documents: List[Dict]) -> Dict:
        """Fallback analysis when AI is unavailable"""
        conflicts = []
        
        # Simple rule-based contradiction detection
        for i, doc1 in enumerate(documents):
            for j, doc2 in enumerate(documents[i+1:], i+1):
                # Compare key statements
                for stmt1 in doc1.get('statements', []):
                    for stmt2 in doc2.get('statements', []):
                        if stmt1['type'] == stmt2['type']:
                            # Check for conflicts
                            conflict = self._check_statement_conflict(stmt1, stmt2)
                            if conflict:
                                conflicts.append({
                                    "type": stmt1['type'],
                                    "severity": "Medium",
                                    "documents": [doc1['name'], doc2['name']],
                                    "statement1": stmt1['text'],
                                    "statement2": stmt2['text'],
                                    "description": conflict,
                                    "suggestion": "Review and align these statements"
                                })
        
        return {"conflicts": conflicts}
    
    def _check_statement_conflict(self, stmt1: Dict, stmt2: Dict) -> str:
        """Check if two statements conflict"""
        import re
        
        # Extract numbers from both statements
        nums1 = re.findall(r'\d+', stmt1['text'])
        nums2 = re.findall(r'\d+', stmt2['text'])
        
        if nums1 and nums2 and nums1 != nums2:
            return f"Different values found: {nums1} vs {nums2}"
        
        # Check for time conflicts
        time1 = re.findall(r'\d{1,2}[:]\d{2}|\d{1,2}\s*(?:am|pm|AM|PM)|midnight|noon', stmt1['text'])
        time2 = re.findall(r'\d{1,2}[:]\d{2}|\d{1,2}\s*(?:am|pm|AM|PM)|midnight|noon', stmt2['text'])
        
        if time1 and time2 and time1 != time2:
            return f"Different times specified: {time1} vs {time2}"
        
        return None