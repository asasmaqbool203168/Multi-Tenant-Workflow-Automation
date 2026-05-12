class EmailService:
    def send_reset_code(self, email: str, code: str) -> bool:
        # Placeholder for sending email
        print(f"Sending reset code {code} to {email}")
        return True

email_service = EmailService()
