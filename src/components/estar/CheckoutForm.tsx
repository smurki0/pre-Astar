'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { csrfFetch } from '@/lib/csrf-fetch';
import { SmartImage } from './SmartImage';
import {
  ShoppingBag,
  CreditCard,
  Truck,
  MapPin,
  Check,
  Loader2,
  Tag,
  AlertCircle,
  Package,
  ShieldCheck,
  Clock,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useCartStore } from '@/store';
import { useLanguage } from '@/lib/i18n';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// Egyptian governorates. Delivery inside Alexandria is a fixed EGP 50;
// every other governorate is quoted and confirmed before dispatch.
const GOVERNORATES = [
  'الإسكندرية', 'القاهرة', 'الجيزة', 'القليوبية', 'الشرقية', 'الدقهلية',
  'الغربية', 'المنوفية', 'البحيرة', 'كفر الشيخ', 'دمياط', 'بورسعيد',
  'الإسماعيلية', 'السويس', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط',
  'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد',
  'مطروح', 'شمال سيناء', 'جنوب سيناء',
] as const;
const ALEXANDRIA = 'الإسكندرية';
const ALEXANDRIA_DELIVERY_FEE = 50;

// Zod schemas for validation
const shippingSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  phone: z.string().min(10, 'Valid phone number is required'),
  altPhone: z.string().optional(),
  email: z.union([z.string().email('Valid email is required'), z.literal('')]).optional(),
  address: z.string().min(5, 'Address is required'),
  governorate: z.string().min(2, 'Governorate is required'),
  city: z.string().min(2, 'City / area is required'),
  postalCode: z.string().optional(),
  notes: z.string().optional(),
});

type ShippingFormData = z.infer<typeof shippingSchema>;

// Format price
function formatPrice(price: number | undefined | null, currencySymbol: string, language: 'en' | 'ar'): string {
  const safePrice = price ?? 0;
  if (language === 'ar') {
    return `${safePrice.toFixed(2)} ${currencySymbol}`;
  }
  return `${currencySymbol}${safePrice.toFixed(2)}`;
}

interface CheckoutFormProps {
  onSuccess?: () => void;
}

export function CheckoutForm({ onSuccess }: CheckoutFormProps) {
  const { language, dir } = useLanguage();
  const { settings } = useSiteSettings();
  const { items, getTotal, clearCart, removeItem } = useCartStore();
  const { toast } = useToast();
  
  const [selectedPayment, setSelectedPayment] = React.useState('cod');
  const [discountCode, setDiscountCode] = React.useState('');
  const [appliedDiscount, setAppliedDiscount] = React.useState<{ type: string; value: number } | null>(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [discountError, setDiscountError] = React.useState('');
  const [showLoginDialog, setShowLoginDialog] = React.useState(false);
  const [isValidatingCart, setIsValidatingCart] = React.useState(true);
  
  // Validate cart items on mount
  React.useEffect(() => {
    const validateCartItems = async () => {
      if (items.length === 0) {
        setIsValidatingCart(false);
        return;
      }
      
      try {
        const productIds = items.map(item => item.productId);
        const response = await csrfFetch('/api/products/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productIds }),
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.invalidIds && data.invalidIds.length > 0) {
            // Remove invalid products from cart
            data.invalidIds.forEach((id: string) => {
              const invalidItem = items.find(item => item.productId === id);
              if (invalidItem) {
                removeItem(id, invalidItem.variantId);
              }
            });
            
            toast({
              title: language === 'ar' ? 'تم تحديث السلة' : 'Cart Updated',
              description: language === 'ar' 
                ? 'تم إزالة بعض المنتجات غير المتوفرة من سلتك'
                : 'Some unavailable products were removed from your cart',
              variant: 'default',
            });
          }
        }
      } catch (error) {
        // Handle error silently
      } finally {
        setIsValidatingCart(false);
      }
    };
    
    validateCartItems();
  }, []);

  const form = useForm<ShippingFormData>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      altPhone: '',
      email: '',
      address: '',
      governorate: '',
      city: '',
      postalCode: '',
      notes: '',
    },
  });

  const currencySymbol = settings.currency_symbol || 'ج.م';
  const codFee = parseFloat(settings.payment_cod_fee) || 0;

  const subtotal = getTotal();

  // Shipping is driven by the governorate: Alexandria is a fixed EGP 50,
  // anywhere else is quoted and confirmed before dispatch (no flat fee,
  // no misleading final total).
  const governorate = form.watch('governorate');
  const isAlexandria = governorate === ALEXANDRIA;
  const shippingKnown = isAlexandria;
  const shippingCost = isAlexandria ? ALEXANDRIA_DELIVERY_FEE : 0;
  const discountAmount = appliedDiscount 
    ? (appliedDiscount.type === 'percentage' 
        ? (subtotal * appliedDiscount.value) / 100 
        : appliedDiscount.value)
    : 0;
  const paymentFee = selectedPayment === 'cod' ? codFee : 0;
  const total = subtotal + shippingCost + paymentFee - discountAmount;
  
  // Cash on delivery only for now, regardless of legacy gateway settings.
  const paymentMethods = [
    {
      id: 'cod',
      nameEn: 'Cash on Delivery',
      nameAr: 'الدفع عند الاستلام',
      icon: Package,
      descriptionEn: codFee > 0 ? `Pay when you receive (+${codFee} ${currencySymbol} fee)` : 'Pay in cash when your order arrives',
      descriptionAr: codFee > 0 ? `ادفعي عند الاستلام (+${codFee} ${currencySymbol})` : 'ادفعي نقدًا لما الطلب يوصلك',
      fee: codFee,
    },
  ];
  
  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) return;
    
    setIsApplyingDiscount(true);
    setDiscountError('');
    
    try {
      const response = await csrfFetch('/api/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          code: discountCode.toUpperCase(),
          subtotal: subtotal 
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.valid && data.discount) {
        setAppliedDiscount({ 
          type: data.discount.type, 
          value: data.discount.value 
        });
        toast({
          title: language === 'ar' ? 'تم تطبيق الخصم' : 'Discount Applied',
          description: language === 'ar' 
            ? `خصم ${data.discount.type === 'percentage' ? data.discount.value + '%' : formatPrice(data.discount.value, currencySymbol, language)}`
            : `${data.discount.type === 'percentage' ? data.discount.value + '%' : formatPrice(data.discount.value, currencySymbol, language)} discount applied`,
        });
      } else {
        setDiscountError(data.error || (language === 'ar' ? 'كود الخصم غير صالح' : 'Invalid discount code'));
        setAppliedDiscount(null);
      }
    } catch (error) {
      // Handle error silently
      setDiscountError(language === 'ar' ? 'خطأ في التحقق من الكود' : 'Error validating code');
    } finally {
      setIsApplyingDiscount(false);
    }
  };
  
  const handlePlaceOrder = async (data: ShippingFormData) => {
    setIsSubmitting(true);
    
    try {
      // Prepare order items
      const orderItems = items.map(item => {
        const variant = item.product.variants.find(v => v.id === item.variantId);
        return {
          productId: item.productId,
          variantId: item.variantId,
          productName: language === 'ar' ? item.product.nameAr : item.product.nameEn,
          variantName: variant?.name || null,
          price: variant?.price ?? item.product.price,
          quantity: item.quantity,
        };
      });
      
      const orderData = {
        items: orderItems,
        shippingAddress: {
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          altPhone: data.altPhone || '',
          email: data.email || '',
          address: data.address,
          governorate: data.governorate,
          city: data.city,
          postalCode: data.postalCode || '',
          notes: data.notes || '',
          shippingNote:
            data.governorate === ALEXANDRIA
              ? 'توصيل داخل الإسكندرية: 50 جنيه'
              : 'شحن المحافظات: يُحدد ويُؤكد مع العميلة قبل الإرسال',
        },
        discountCode: appliedDiscount ? discountCode.toUpperCase() : null,
        paymentMethod: 'cod',
        shippingZoneId: null,
        shippingZoneName: data.governorate,
        subtotal,
        shipping: shippingCost,
        tax: 0,
        discount: discountAmount,
        total,
      };
      
      const response = await csrfFetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(orderData),
      });
      
      if (response.ok) {
        clearCart();
        onSuccess?.();
      } else {
        const error = await response.json();
        
        // Check if login is required
        if (response.status === 401 && error.requireLogin) {
          setShowLoginDialog(true);
          return;
        }
        
        // Check if products are unavailable
        if (response.status === 400 && error.missingProducts) {
          toast({
            title: language === 'ar' ? 'منتجات غير متوفرة' : 'Products Unavailable',
            description: language === 'ar' 
              ? 'بعض المنتجات في سلتك لم تعد متوفرة. يرجى تحديث الصفحة والمحاولة مرة أخرى.'
              : 'Some products in your cart are no longer available. Please refresh and try again.',
            variant: 'destructive',
          });
          return;
        }
        
        throw new Error(error.error || 'Failed to place order');
      }
    } catch (error) {
      // Handle error silently
      toast({
        title: language === 'ar' ? 'خطأ' : 'Error',
        description: error instanceof Error ? error.message : (language === 'ar' ? 'فشل في إرسال الطلب' : 'Failed to place order'),
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-background" dir={dir}>
      {/* Cart Validation Loading */}
      {isValidatingCart && (
        <div className="fixed inset-0 bg-background/80 z-50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">
              {language === 'ar' ? 'جاري التحقق من السلة...' : 'Validating cart...'}
            </p>
          </div>
        </div>
      )}
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {language === 'ar' ? 'إتمام الشراء' : 'Checkout'}
          </h1>
          <p className="text-muted-foreground">
            {language === 'ar'
              ? 'أكملي طلبك بخطوات بسيطة'
              : 'Complete your order in a few simple steps'}
          </p>
        </div>
        
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Address */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MapPin className="h-5 w-5 text-primary" />
                  {language === 'ar' ? 'عنوان الشحن' : 'Shipping Address'}
                </CardTitle>
                <CardDescription>
                  {language === 'ar'
                    ? 'أدخلي عنوان التوصيل'
                    : 'Enter your delivery address'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'الاسم الأول' : 'First Name'}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={language === 'ar' ? 'الاسم الأول' : 'First name'}
                                className="rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'الاسم الأخير' : 'Last Name'}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={language === 'ar' ? 'الاسم الأخير' : 'Last name'}
                                className="rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'البريد الإلكتروني (اختياري)' : 'Email (optional)'}
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="email@example.com"
                                className="rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="tel"
                                placeholder="+20 XXX XXX XXXX"
                                className="rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {language === 'ar' ? 'العنوان' : 'Street Address'}
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder={language === 'ar' ? 'الشارع، الحي، رقم المبنى' : 'Street, District, Building No.'}
                              className="rounded-lg"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="governorate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'المحافظة' : 'Governorate'}
                            </FormLabel>
                            <FormControl>
                              <select
                                className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm"
                                {...field}
                              >
                                <option value="">
                                  {language === 'ar' ? 'اختاري المحافظة' : 'Select governorate'}
                                </option>
                                {GOVERNORATES.map((gov) => (
                                  <option key={gov} value={gov}>
                                    {gov}
                                    {gov === ALEXANDRIA
                                      ? language === 'ar'
                                        ? ' - توصيل 50 جنيه'
                                        : ' - EGP 50 delivery'
                                      : ''}
                                  </option>
                                ))}
                              </select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'المدينة / الحي / المنطقة' : 'City / Area'}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={language === 'ar' ? 'مثال: المندرة، سموحة، مدينة نصر' : 'e.g. Mandara, Smouha, Nasr City'}
                                className="rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="altPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'رقم بديل (اختياري)' : 'Alternative phone (optional)'}
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="tel"
                                placeholder="+20 XXX XXX XXXX"
                                className="rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {language === 'ar' ? 'علامة مميزة / ملاحظات (اختياري)' : 'Landmark / notes (optional)'}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={language === 'ar' ? 'أقرب علامة مميزة أو أي ملاحظة' : 'Nearest landmark or any note'}
                                className="rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
            
            {/* Shipping cost, driven by the selected governorate */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Truck className="h-5 w-5 text-primary" />
                  {language === 'ar' ? 'الشحن والتوصيل' : 'Shipping & Delivery'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start gap-3 rounded-xl border border-border p-4 bg-muted/40 text-foreground">
                  <Package className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">
                      {!governorate
                        ? language === 'ar'
                          ? 'اختاري المحافظة لمعرفة تكلفة الشحن'
                          : 'Select your governorate to see the shipping cost'
                        : isAlexandria
                          ? language === 'ar'
                            ? `التوصيل داخل الإسكندرية: ${ALEXANDRIA_DELIVERY_FEE} جنيه`
                            : `Alexandria delivery: EGP ${ALEXANDRIA_DELIVERY_FEE}`
                          : language === 'ar'
                            ? `شحن ${governorate}: يُحدد عند تأكيد الطلب`
                            : `Shipping to ${governorate}: confirmed when we confirm your order`}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {language === 'ar'
                        ? 'الدفع عند الاستلام. لباقي المحافظات مفيش سعر ثابت، بنحدد الشحن حسب العنوان ونؤكده معكِ قبل الإرسال، ومفيش تنفيذ قبل موافقتك على الإجمالي النهائي.'
                        : 'Cash on delivery. Other governorates have no fixed price; we quote shipping for your address and confirm it before dispatch, with nothing sent before you approve the final total.'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Payment Method */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CreditCard className="h-5 w-5 text-primary" />
                  {language === 'ar' ? 'طريقة الدفع' : 'Payment Method'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={selectedPayment}
                  onValueChange={setSelectedPayment}
                  className="space-y-3"
                >
                  {paymentMethods.map((method) => (
                    <label
                      key={method.id}
                      className={cn(
                        'flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all',
                        selectedPayment === method.id
                          ? 'border-primary bg-primary/10'
                          : 'border-gray-200 hover:border-primary/50'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value={method.id} />
                        <div className="flex items-center gap-2">
                          <method.icon className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">
                              {language === 'ar' ? method.nameAr : method.nameEn}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {language === 'ar' ? method.descriptionAr : method.descriptionEn}
                            </p>
                          </div>
                        </div>
                      </div>
                      {selectedPayment === method.id && (
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </label>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>
            
            {/* Place Order Button - Mobile */}
            <div className="lg:hidden">
              <Button
                onClick={form.handleSubmit(handlePlaceOrder)}
                disabled={isSubmitting || items.length === 0}
                className="w-full h-14 rounded-full text-lg font-semibold bg-primary hover:bg-primary/90"
                size="lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    {language === 'ar' ? 'جاري المعالجة...' : 'Processing...'}
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-5 w-5 mr-2" />
                    {language === 'ar' ? 'تأكيد الطلب' : 'Place Order'}
                  </>
                )}
              </Button>
            </div>
          </div>
          
          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <Card className="border-0 shadow-sm sticky top-4 bg-card text-card-foreground">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShoppingBag className="h-5 w-5 text-primary" />
                  {language === 'ar' ? 'ملخص الطلب' : 'Order Summary'}
                  <Badge variant="secondary" className="ms-2">
                    {items.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Order Items */}
                <ScrollArea className="h-64">
                  <div className="space-y-3 pe-2">
                    <AnimatePresence mode="popLayout">
                      {items.map((item) => {
                        const variant = item.product.variants.find((v) => v.id === item.variantId);
                        const price = variant?.price ?? item.product.price;
                        const image =
                          (variant?.color &&
                            item.product.images.find((img) => img.alt?.includes(variant.color as string))?.url) ||
                          item.product.images[0]?.url;
                        const variantLabel = variant
                          ? [variant.color, variant.size].filter(Boolean).join(' - ') || variant.name
                          : '';
                        
                        return (
                          <motion.div
                            key={`${item.productId}-${item.variantId}`}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="flex gap-3 p-2 rounded-lg bg-muted text-foreground"
                          >
                            <div className="relative w-16 h-16 rounded-md overflow-hidden bg-muted shrink-0">
                              {image ? (
                                <SmartImage
                                  src={image}
                                  alt={item.product.nameEn}
                                  fill
                                  sizes="64px"
                                  quality={60}
                                  className="object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <ShoppingBag className="h-6 w-6 text-gray-300" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm line-clamp-1">
                                {language === 'ar' ? item.product.nameAr : item.product.nameEn}
                              </p>
                              {variant && (
                                <p className="text-xs text-muted-foreground">
                                  {variantLabel}
                                </p>
                              )}
                              <div className="flex justify-between items-center mt-1">
                                <span className="text-xs text-muted-foreground">
                                  x{item.quantity}
                                </span>
                                <span className="font-semibold text-sm">
                                  {formatPrice(price * item.quantity, currencySymbol, language)}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </ScrollArea>
                
                {/* Shipping terms */}
                <div className="mb-4 bg-muted/60 text-foreground rounded-lg p-3 flex items-start gap-2 text-sm">
                  <Truck className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                  <span>
                    {language === 'ar'
                      ? 'الدفع عند الاستلام. التوصيل داخل الإسكندرية 50 جنيه، وشحن باقي المحافظات يُحدد عند تأكيد الطلب.'
                      : 'Cash on delivery. Alexandria delivery is EGP 50; other governorates are quoted on order confirmation.'}
                  </span>
                </div>
                
                <Separator />
                
                {/* Discount Code */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    {language === 'ar' ? 'كود الخصم' : 'Discount Code'}
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder={language === 'ar' ? 'أدخلي الكود' : 'Enter code'}
                      value={discountCode}
                      onChange={(e) => {
                        setDiscountCode(e.target.value)
                        setDiscountError('')
                      }}
                      className="rounded-lg"
                      disabled={appliedDiscount !== null}
                    />
                    {appliedDiscount ? (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setAppliedDiscount(null)
                          setDiscountCode('')
                        }}
                        className="shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={handleApplyDiscount}
                        disabled={isApplyingDiscount || !discountCode.trim()}
                        className="shrink-0"
                      >
                        {isApplyingDiscount ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          language === 'ar' ? 'تطبيق' : 'Apply'
                        )}
                      </Button>
                    )}
                  </div>
                  {discountError && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {discountError}
                    </p>
                  )}
                  {appliedDiscount && (
                    <div className="flex items-center gap-2 text-green-600">
                      <Check className="h-4 w-4" />
                      <span className="text-sm">
                        {appliedDiscount.type === 'percentage'
                          ? (language === 'ar' 
                              ? `خصم ${appliedDiscount.value}% مطبق`
                              : `${appliedDiscount.value}% discount applied`)
                          : (language === 'ar'
                              ? `خصم ${formatPrice(appliedDiscount.value, currencySymbol, language)} مطبق`
                              : `${formatPrice(appliedDiscount.value, currencySymbol, language)} discount applied`)}
                      </span>
                    </div>
                  )}
                </div>
                
                <Separator />
                
                {/* Order Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {language === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}
                    </span>
                    <span>{formatPrice(subtotal, currencySymbol, language)}</span>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {language === 'ar' ? 'الشحن' : 'Shipping'}
                    </span>
                    <span className="text-foreground font-medium">
                      {shippingKnown
                        ? formatPrice(shippingCost, currencySymbol, language)
                        : language === 'ar'
                          ? 'يُحدد عند تأكيد الطلب'
                          : 'Confirmed on order confirmation'}
                    </span>
                  </div>
                  
                  {appliedDiscount && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>
                        {language === 'ar' ? 'الخصم' : 'Discount'}
                      </span>
                      <span>-{formatPrice(discountAmount, currencySymbol, language)}</span>
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="flex justify-between font-semibold text-lg text-foreground">
                    <span>
                      {shippingKnown
                        ? language === 'ar'
                          ? 'الإجمالي عند الاستلام'
                          : 'Total on delivery'
                        : language === 'ar'
                          ? 'الإجمالي قبل الشحن'
                          : 'Total before shipping'}
                    </span>
                    <span className="text-primary">{formatPrice(total, currencySymbol, language)}</span>
                  </div>
                  {!shippingKnown && (
                    <p className="text-xs text-muted-foreground">
                      {language === 'ar'
                        ? 'هنأكد تكلفة الشحن والإجمالي النهائي معكِ قبل تنفيذ الطلب.'
                        : 'We will confirm the shipping cost and final total with you before dispatch.'}
                    </p>
                  )}
                </div>
                
                {/* Place Order Button - Desktop */}
                <Button
                  onClick={form.handleSubmit(handlePlaceOrder)}
                  disabled={isSubmitting || items.length === 0}
                  className="w-full h-12 rounded-full font-semibold hidden lg:flex bg-primary hover:bg-primary/90"
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      {language === 'ar' ? 'جاري المعالجة...' : 'Processing...'}
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-5 w-5 mr-2" />
                      {language === 'ar' ? 'تأكيد الطلب' : 'Place Order'}
                    </>
                  )}
                </Button>
                
                {/* Security Badges */}
                <div className="flex items-center justify-center gap-4 pt-2">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ShieldCheck className="h-4 w-4" />
                    {language === 'ar' ? 'الدفع عند الاستلام' : 'Cash on delivery'}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    {language === 'ar' ? 'تأكيد قبل الإرسال' : 'Confirmed before dispatch'}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* Login Required Dialog */}
      <Dialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <AlertCircle className="h-5 w-5" />
              {language === 'ar' ? 'تسجيل الدخول مطلوب' : 'Login Required'}
            </DialogTitle>
            <DialogDescription className="text-center pt-4">
              {language === 'ar' 
                ? 'يجب تسجيل الدخول لإتمام الطلب. سجلي دخولك أو أنشئي حساباً جديداً للمتابعة.'
                : 'You need to login to place an order. Please login or create a new account to continue.'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-4">
            <Button
              onClick={() => {
                setShowLoginDialog(false);
                window.location.href = '/?view=login';
              }}
              className="w-full bg-primary hover:bg-primary/90"
            >
              {language === 'ar' ? 'تسجيل الدخول' : 'Login'}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setShowLoginDialog(false);
                window.location.href = '/?view=login';
              }}
              className="w-full"
            >
              {language === 'ar' ? 'إنشاء حساب جديد' : 'Create New Account'}
            </Button>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setShowLoginDialog(false)}
              className="w-full"
            >
              {language === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
