import json
import logging
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from app.db import models
from app.services.ai_engine import ai_engine

logger = logging.getLogger(__name__)

class WorkflowEngine:
    def __init__(self, db: Session):
        self.db = db

    def execute_workflow(self, request_id: int):
        """
        Executes the workflow assigned to a request.
        """
        request = self.db.query(models.WorkflowRequest).filter(models.WorkflowRequest.id == request_id).first()
        if not request or not request.workflow:
            logger.warning(f"No workflow found for request {request_id}")
            return

        try:
            steps = json.loads(request.workflow.steps)
        except Exception as e:
            logger.error(f"Failed to parse workflow steps for request {request_id}: {e}")
            return

        # Find the starting node (first node for now)
        if not steps:
            return

        current_node_id = steps[0]["id"]
        nodes_dict = {node["id"]: node for node in steps}

        visited = set()
        
        while current_node_id and current_node_id not in visited:
            visited.add(current_node_id)
            node = nodes_dict.get(current_node_id)
            if not node:
                break

            logger.info(f"Executing node: {node['id']} ({node['type']})")
            next_node_id = self._execute_node(node, request)
            
            if next_node_id:
                current_node_id = next_node_id
            else:
                current_node_id = node.get("next")

        self.db.commit()
        self.db.refresh(request)

    def _execute_node(self, node: Dict[str, Any], request: models.WorkflowRequest) -> Optional[str]:
        node_type = node.get("type")
        config = node.get("config", {})

        if node_type == "ai_analysis":
            analysis_results = ai_engine.analyze_request(request)
            for key, value in analysis_results.items():
                setattr(request, key, value)
            return None # Use default 'next'

        elif node_type == "condition":
            field = config.get("field")
            operator = config.get("operator")
            value = config.get("value")
            
            # Get the actual value from the request object
            actual_value = getattr(request, field, None)
            
            condition_met = False
            if actual_value is not None:
                if operator == "lt":
                    condition_met = actual_value < value
                elif operator == "gt":
                    condition_met = actual_value > value
                elif operator == "eq":
                    condition_met = actual_value == value
            
            return config.get("true_next") if condition_met else config.get("false_next")

        elif node_type == "update_status":
            status_str = config.get("status")
            if status_str in models.WorkflowState.__members__:
                request.status = models.WorkflowState[status_str]
            return None

        elif node_type == "assign_manager":
            manager_id = config.get("manager_id")
            if manager_id:
                request.manager_id = manager_id
            return None

        elif node_type == "web_search":
            task_results = ai_engine.perform_web_task(request)
            request.task_results = task_results
            return None

        return None

workflow_engine = WorkflowEngine
