import docx
import os

def read_docx(file_path):
    doc = docx.Document(file_path)
    full_text = []
    
    for para in doc.paragraphs:
        if para.text.strip():
            full_text.append(para.text)
            
    for table in doc.tables:
        full_text.append("\n--- Table ---")
        for row in table.rows:
            row_text = [cell.text.strip() for cell in row.cells]
            full_text.append(" | ".join(row_text))
            
    return '\n'.join(full_text)

file_path = r'c:\Users\CyberifyDevelopers\Desktop\Multi-Tenant-Workflow-Automation\docx\AI_Workflow_Automation_System.docx'
if os.path.exists(file_path):
    text = read_docx(file_path)
    with open(r'c:\Users\CyberifyDevelopers\Desktop\Multi-Tenant-Workflow-Automation\scratch\requirements.txt', 'w', encoding='utf-8') as f:
        f.write(text)
    print("Extracted text saved to scratch/requirements.txt")
else:
    print(f"File not found: {file_path}")
