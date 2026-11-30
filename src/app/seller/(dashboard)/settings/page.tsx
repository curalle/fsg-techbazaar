import { requireSeller } from "@/lib/auth";
import { StoreSettingsForm } from "@/components/seller/store-settings-form";

export default async function StoreSettingsPage() {
  const { seller } = await requireSeller();
  return (
    <div className="mx-auto max-w-2xl">
      <StoreSettingsForm seller={{ storeName: seller.storeName, description: seller.description ?? "", phone: seller.phone ?? "", logo: seller.logo ?? "", slug: seller.slug }} />
    </div>
  );
}
