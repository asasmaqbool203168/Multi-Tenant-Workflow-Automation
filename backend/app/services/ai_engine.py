import os
import json
from dotenv import load_dotenv
from openai import OpenAI
from app.db.models import WorkflowRequest, UrgencyLevel, WorkflowState

load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

class AIEngine:
    @staticmethod
    def analyze_request(request: WorkflowRequest):
        prompt = f"""
You are an AI Workflow Automation Engine. Analyze the following employee request and return ONLY a valid JSON object with the required structure. Do not include markdown formatting like ```json or anything else outside the JSON object.

Request Details:
- Title: {request.title}
- Description: {request.description}
- Type: {request.request_type.value}
- Amount: {request.amount if request.amount else 'N/A'}

Analyze the request and provide the following fields in your JSON response:
1. "urgency": Must be one of ["Low", "Medium", "High"].
2. "risk_score": An integer from 0 to 100 representing the risk of approving this request.
3. "ai_summary": A short, plain-language summary of the request.
4. "anomaly_flag": A boolean (true or false) indicating if this request looks highly unusual or suspicious.
5. "ai_suggestion": Must be one of ["Approve", "Reject", "Requires Careful Review"].

Example output format:
{{
  "urgency": "Medium",
  "risk_score": 45,
  "ai_summary": "Employee is requesting $500 for a new office chair.",
  "anomaly_flag": false,
  "ai_suggestion": "Approve"
}}
"""

        try:
            response = client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a helpful and strict AI analysis engine."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
            )
            
            result_text = response.choices[0].message.content.strip()
            
            # Basic cleanup in case GPT adds markdown
            if result_text.startswith("```json"):
                result_text = result_text[7:]
            if result_text.endswith("```"):
                result_text = result_text[:-3]
                
            parsed_result = json.loads(result_text)
            
            # Map urgency text to Enum safely
            urgency_text = parsed_result.get("urgency", "Low")
            try:
                urgency = UrgencyLevel(urgency_text)
            except ValueError:
                urgency = UrgencyLevel.LOW
                
            print(f"--- AI ANALYSIS COMPLETE for Request: {request.title} ---")
            print(f"Result: {json.dumps(parsed_result, indent=2)}")

            return {
                "urgency": urgency,
                "risk_score": int(parsed_result.get("risk_score", 50)),
                "ai_summary": parsed_result.get("ai_summary", "Summary unavailable."),
                "anomaly_flag": bool(parsed_result.get("anomaly_flag", False)),
                "ai_suggestion": parsed_result.get("ai_suggestion", "Requires Careful Review")
            }
            
        except Exception as e:
            print(f"AI Analysis Error: {e}")
            return {
                "urgency": UrgencyLevel.MEDIUM,
                "risk_score": 50,
                "ai_summary": f"Fallback summary: AI Analysis failed. Error: {str(e)}",
                "anomaly_flag": True,
                "ai_suggestion": "Requires Careful Review"
            }

    @staticmethod
    def perform_web_task(request: WorkflowRequest):
        prompt = f"""
You are an AI Agent capable of performing web tasks. The user has submitted a request that requires an automated task (like a Google search or information gathering).

Request Title: {request.title}
Request Description: {request.description}

YOUR TASK: 
1. If the request asks for a search (e.g., "Search for...", "Look up..."), provide a detailed research report.
2. Use your internal knowledge to act as a real-time search engine.
3. Provide a structured, professional report in Markdown format.
4. If it's a purchase request, find average prices and reliable vendors.
5. If it's a general query, provide the latest relevant information.

Return ONLY the markdown report text.
"""
        try:
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": "You are a professional AI research agent."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"Web Task Error: {e}")
            return f"Error performing automated research: {str(e)}"

ai_engine = AIEngine()
