import Stripe from 'stripe';

export async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? 'repl ' + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? 'depl ' + process.env.WEB_REPL_RENEWAL
      : null;

  if (!xReplitToken) {
    console.warn('X_REPLIT_TOKEN not found for repl/depl');
    return null;
  }

  const connectorName = 'stripe';
  const isProduction = process.env.REPLIT_DEPLOYMENT === '1';
  const targetEnvironment = isProduction ? 'production' : 'development';

  const url = new URL(`https://${hostname}/api/v2/connection`);
  url.searchParams.set('include_secrets', 'true');
  url.searchParams.set('connector_names', connectorName);
  url.searchParams.set('environment', targetEnvironment);

  try {
    const response = await fetch(url.toString(), {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    });

    const data = await response.json();
    const connectionSettings = data.items?.[0];

    if (!connectionSettings || (!connectionSettings.settings.publishable || !connectionSettings.settings.secret)) {
      console.warn(`Stripe ${targetEnvironment} connection not found`);
      return null;
    }

    return {
      publishableKey: connectionSettings.settings.publishable,
      secretKey: connectionSettings.settings.secret,
    };
  } catch (err) {
    console.warn('Failed to fetch Stripe credentials:', err);
    return null;
  }
}

export async function getUncachableStripeClient() {
  const creds = await getCredentials();
  if (!creds) throw new Error('Stripe not configured');
  return new Stripe(creds.secretKey, {
    apiVersion: '2025-08-27.basil',
  });
}

export async function getStripePublishableKey() {
  const creds = await getCredentials();
  if (!creds) throw new Error('Stripe not configured');
  return creds.publishableKey;
}

export async function getStripeSecretKey() {
  const creds = await getCredentials();
  if (!creds) throw new Error('Stripe not configured');
  return creds.secretKey;
}

let stripeSync: any = null;

export async function getStripeSync() {
  if (!stripeSync) {
    const creds = await getCredentials();
    if (!creds) throw new Error('Stripe not configured');
    const { StripeSync } = await import('stripe-replit-sync');

    stripeSync = new StripeSync({
      poolConfig: {
        connectionString: process.env.DATABASE_URL!,
        max: 2,
      },
      stripeSecretKey: creds.secretKey,
    });
  }
  return stripeSync;
}
