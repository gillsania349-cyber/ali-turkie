import Link from 'next/link';
import { TranslatedText } from '@/components/i18n/TranslatedText';

interface OrderItem {
  id: number;
  name: string;
  brand: string;
  packSize: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  size: string;
  color: string;
}

interface OrderSummaryProps {
  items: OrderItem[];
  subtotal: string;
  shipping: string;
  tax: string;
  total: string;
}

export default function OrderSummary({ items, subtotal, shipping, tax, total }: OrderSummaryProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-24">
      <h2 className="text-lg font-semibold text-[#0F172A] mb-6">Order Summary</h2>

      {/* Order Items */}
      <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
        {items.map((item) => (
          <div key={item.id} className="flex gap-3 pb-4 border-b border-gray-100 last:border-0">
            <Link href={`/wholesale/products/${item.id}`} className="flex-shrink-0">
              <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden">
                <img
                  src={`https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80`}
                  alt={item.name}
                  className="w-full h-full object-contain bg-white"
                />
              </div>
            </Link>
            <div className="flex-1 min-w-0">
              <Link href={`/wholesale/products/${item.id}`} className="block">
                <p className="text-xs font-bold text-[#0F172A] mb-0.5 uppercase truncate">{item.brand}</p>
              </Link>
              <Link href={`/wholesale/products/${item.id}`} className="block">
                <h3 className="text-sm font-medium text-[#0F172A] mb-1 line-clamp-1 hover:text-[#64748B] transition-colors">
                  <TranslatedText text={item.name} />
                </h3>
              </Link>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-1">
                <span>{item.size}</span>
                <span>•</span>
                <span className="capitalize">{item.color}</span>
                <span>•</span>
                <span>Qty: {item.quantity}</span>
              </div>
              <p className="text-sm font-semibold text-[#0F172A]">{item.totalPrice}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Details */}
      <div className="space-y-3 mb-6 pt-4 border-t border-gray-200">
        <div className="flex justify-between text-sm">
          <span className="text-[#64748B]">Subtotal</span>
          <span className="font-medium text-[#0F172A]">{subtotal}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-[#64748B]">Shipping</span>
          <span className="font-medium text-[#16A34A]">{shipping === '₺0' ? 'Free' : shipping}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-[#64748B]">Tax</span>
          <span className="font-medium text-[#0F172A]">{tax}</span>
        </div>
        <div className="border-t border-gray-200 pt-4 flex justify-between">
          <span className="text-base font-semibold text-[#0F172A]">Total</span>
          <span className="text-xl font-bold text-[#0F172A]">{total}</span>
        </div>
      </div>

      {/* Place Order Button */}
      <button
        type="submit"
        form="checkout-form"
        className="w-full text-center px-6 py-3 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors mb-4"
      >
        Place Order
      </button>

      {/* Security Info */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex items-center gap-2 text-xs text-[#64748B] mb-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <span>Secure checkout guaranteed</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span>Your data is safe and secure</span>
        </div>
      </div>
    </div>
  );
}

