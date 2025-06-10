import { CartDisplay } from "@/components/cart/cart-display";

export default function CartPage() {
  return (
    <div className="container py-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold font-headline text-primary">Your Shopping Cart</h1>
        <p className="text-lg text-muted-foreground mt-2">Ready to feast? Let's finalize your order.</p>
      </header>
      <CartDisplay />
    </div>
  );
}
