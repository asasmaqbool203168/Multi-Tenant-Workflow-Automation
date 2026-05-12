class StripeService:
    def create_customer(self, user):
        # Placeholder for stripe customer creation
        print(f"Creating stripe customer for {user.email}")
        return f"cus_placeholder_{user.id}"

stripe_service = StripeService()
