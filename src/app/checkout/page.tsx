import { getActiveExchangeRate } from "@/lib/data/store";
import { getIntegrationStatus } from "@/lib/config/env";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [{ rate }, integrations] = await Promise.all([
    getActiveExchangeRate(),
    Promise.resolve(getIntegrationStatus()),
  ]);

  return <CheckoutFlow initialRate={rate} integrations={integrations} />;
}
