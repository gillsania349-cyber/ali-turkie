'use client';

import { X, Trash2, ShoppingBag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSocialUi } from '@/lib/social-media/useSocialUi';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';
import { toast } from 'sonner';
import { SocialVariationChips } from '@/components/social-media/ui/social-variation-chips';
import { TranslatedText } from '@/components/i18n/TranslatedText';

interface ShoppingCartProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShoppingCart({ isOpen, onClose }: ShoppingCartProps) {
  const { cartItems, removeFromCart, clearCart } = useSocialUi();

  const total = cartItems.reduce(
    (sum, item) => sum + item.price * Math.max(1, Number(item.cartQuantity ?? 1)),
    0,
  );

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    toast.success('Proceeding to checkout...');
    // In a real app, navigate to checkout page
  };

  const handleRemoveItem = (productId: string) => {
    removeFromCart(productId);
    toast.success('Item removed from cart');
  };

  const handleClearCart = () => {
    clearCart();
    toast.success('Cart cleared');
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag size={20} />
            Shopping Cart ({cartItems.length})
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-col h-full pt-6">
          {/* Cart Items */}
          <div className="flex-1 overflow-auto -mx-6 px-6">
            {cartItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <ShoppingBag size={48} className="text-gray-300 mb-4" />
                <p className="text-gray-500">Your cart is empty</p>
                <p className="text-sm text-gray-400 mt-2">
                  Add items from the feed or shop
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {cartItems.map((item) => (
                    <motion.div
                      key={item.cartLineId ?? item.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="flex gap-4 pb-4 border-b border-gray-200"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-20 h-20 object-cover rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm mb-1 truncate">
                          <TranslatedText text={item.title} />
                        </h3>
                        <p className="text-xs text-gray-500 mb-1">
                          {item.category}
                          {item.condition ? ` - ${item.condition}` : ''}
                        </p>
                        <SocialVariationChips item={item} className="mb-1" />
                        <p className="text-xs text-gray-500 mb-1">
                          Qty: {Math.max(1, Number(item.cartQuantity ?? 1))}
                        </p>
                        <p className="text-sm">
                          ₺
                          {(
                            item.price * Math.max(1, Number(item.cartQuantity ?? 1))
                          ).toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveItem(item.cartLineId ?? item.id)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Cart Footer */}
          {cartItems.length > 0 && (
            <motion.div
              className="border-t border-gray-200 pt-4 pb-6 -mx-6 px-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm text-gray-600">Subtotal</span>
                <span className="text-lg">₺{total.toFixed(2)}</span>
              </div>

              <button
                onClick={handleCheckout}
                className="w-full bg-black text-white py-3 rounded-lg text-sm hover:bg-gray-900 transition-colors mb-2"
              >
                Checkout
              </button>

              <button
                onClick={handleClearCart}
                className="w-full text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Clear Cart
              </button>
            </motion.div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}




