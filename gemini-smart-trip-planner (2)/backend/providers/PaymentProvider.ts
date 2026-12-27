import Stripe from 'stripe';

export class PaymentProvider {
  private stripe: Stripe | null = null;
  private isConfigured: boolean = false;

  constructor() {
    const key = process.env.STRIPE_SECRET_KEY;
    if (key && key.startsWith('sk_')) {
      this.stripe = new Stripe(key, { apiVersion: '2023-10-16' as any });
      this.isConfigured = true;
    } else {
      console.warn("Stripe API keys missing. PaymentProvider is in simulation/unavailable mode.");
    }
  }

  async createPaymentOrder(amount: number, currency: string = 'INR', receiptId: string) {
    if (!this.isConfigured || !this.stripe) {
      return { success: false, error: "Live payments currently unavailable", errorCode: "PROVIDER_NOT_CONFIGURED" };
    }
    
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Stripe expects smallest currency unit
        currency: currency.toLowerCase(),
        metadata: { receiptId }
      });
      
      return { 
        success: true, 
        clientSecret: paymentIntent.client_secret,
        orderId: paymentIntent.id 
      };
    } catch (error: any) {
      console.error("Stripe payment order error:", error);
      return { success: false, error: "Failed to create live payment order", details: error.message };
    }
  }
}
