import PyPDF2
import docx
from typing import Dict, List
import re

class DocumentProcessor:
    @staticmethod
    def extract_text(file_path: str, file_type: str) -> str:
        """Extract text from various document formats"""
        text = ""
        
        if file_type == '.pdf':
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for page in pdf_reader.pages:
                    text += page.extract_text()
                    
        elif file_type in ['.docx', '.doc']:
            doc = docx.Document(file_path)
            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"
                
        elif file_type == '.txt':
            with open(file_path, 'r', encoding='utf-8') as file:
                text = file.read()
                
        return text
    
    @staticmethod
    def extract_key_statements(text: str) -> List[Dict]:
        """Extract key statements about rules, deadlines, policies"""
        statements = []
        
        # Patterns to identify important statements
        patterns = [
            r'(?i)(deadline|submit|due|before|after).*?(\d{1,2}[:]\d{2}|midnight|noon|\d{1,2}\s*(?:am|pm|AM|PM))',
            r'(?i)(attendance|required|minimum|mandatory).*?(\d+%|\d+\s*percent)',
            r'(?i)(notice|notification|inform).*?(\d+\s*(?:weeks?|months?|days?))',
            r'(?i)(fine|penalty|fee).*?(\$?\d+|\d+\s*(?:dollars?|rupees?))',
            r'(?i)(must|should|required to|need to).*?[.]',
            r'(?i)(policy|rule|regulation|guideline).*?[:]\s*(.+?)[.]'
        ]
        
        for pattern in patterns:
            matches = re.finditer(pattern, text)
            for match in matches:
                statements.append({
                    'text': match.group(0),
                    'type': self._classify_statement(match.group(0)),
                    'position': match.start()
                })
                
        return statements
    
    @staticmethod
    def _classify_statement(statement: str) -> str:
        """Classify the type of statement"""
        statement_lower = statement.lower()
        
        if any(word in statement_lower for word in ['deadline', 'submit', 'due', 'before']):
            return 'deadline'
        elif any(word in statement_lower for word in ['attendance', 'present', 'absent']):
            return 'attendance'
        elif any(word in statement_lower for word in ['notice', 'notification', 'inform']):
            return 'notice_period'
        elif any(word in statement_lower for word in ['fine', 'penalty', 'fee']):
            return 'penalty'
        elif any(word in statement_lower for word in ['policy', 'rule', 'regulation']):
            return 'policy'
        else:
            return 'general'