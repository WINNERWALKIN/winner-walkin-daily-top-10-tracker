import { getUncachableStripeClient } from './server/stripeClient';

async function seedProducts() {
  try {
    const stripe = await getUncachableStripeClient();
    
    console.log("Searching for existing Pro Plan...");
    const existing = await stripe.products.search({ query: "name:'Winner Walkin Pro'" });
    
    if (existing.data.length > 0) {
      console.log("Winner Walkin Pro already exists:", existing.data[0].id);
      return;
    }

    console.log("Creating Winner Walkin Pro Product...");
    const product = await stripe.products.create({
      name: 'Winner Walkin Pro',
      description: 'Full access to the Daily Top 10 Tracker and Smart Rollover features.',
      metadata: { role: 'pro' }
    });

    console.log("Creating Price...");
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: 299, // $2.99
      currency: 'usd',
      recurring: { interval: 'month' },
    });

    console.log("Success! Product ID:", product.id, "Price ID:", price.id);
    console.log("Update your frontend with this Price ID for the SUBSCRIBE button.");
  } catch (err) {
    console.error("Seed failed:", err);
  }
}

seedProducts();
